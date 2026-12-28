const express = require('express');
const SpecialRequest = require('../models/SpecialRequest');
const Property = require('../models/Property');
const { Conversation } = require('../models/Chat');
const { User } = require('../models/User');
const { authenticate, requireDepartment } = require('../middleware/auth');
const { parseSmartQuery, scorePropertyMatch } = require('../utils/smartParser');
const { asyncHandler, notifyAdmins, notifyUser } = require('../utils/helpers');

const router = express.Router();

// POST /api/requests — create a natural-language special property request + smart matches + notify admin
router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { queryText } = req.body;
    if (!queryText || String(queryText).trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please describe the property you need (e.g. "ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool").',
      });
    }

    const parsedCriteria = parseSmartQuery(queryText);
    const liveProps = await Property.find({ status: 'live' }).limit(300);

    const ranked = liveProps
      .map((p) => ({ property: p, ...scorePropertyMatch(p, parsedCriteria) }))
      .filter((r) => r.matchScore >= 20)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 20);

    const conv = await Conversation.create({
      type: 'special_request',
      participants: [req.user._id],
      subject: `Special Request: ${String(queryText).slice(0, 50)}`,
      hideIdentities: false,
      lastMessageText: String(queryText).slice(0, 120),
    });

    const requestDoc = await SpecialRequest.create({
      user: req.user._id,
      queryText: String(queryText).trim(),
      parsedCriteria,
      matchedProperties: ranked.map((r) => ({
        property: r.property._id,
        matchScore: r.matchScore,
        matchedTags: r.matchedTags,
      })),
      matchCount: ranked.length,
      status: 'open',
      priority: ranked.length === 0 ? 'high' : 'normal',
      conversation: conv._id,
      followUps: [
        {
          sender: req.user._id,
          senderRole: req.user.role,
          senderName: req.user.fullName,
          message: `Submitted request: "${String(queryText).trim()}"`,
        },
      ],
    });

    conv.specialRequest = requestDoc._id;
    await conv.save();

    await notifyAdmins({
      User,
      title: 'New Special Property Request',
      message: `${req.user.fullName} requested: "${String(queryText).slice(0, 90)}" (${ranked.length} auto-matches found).`,
      category: 'request',
      metadata: { requestId: requestDoc._id },
    });

    res.status(201).json({
      success: true,
      message:
        ranked.length > 0
          ? `Found ${ranked.length} matching property option(s)! Your request was also sent to RENTPRO Admin for personal follow-up.`
          : 'No exact match yet, so we escalated your special request to RENTPRO Admin and added it to your follow-up list.',
      request: requestDoc,
      parsedCriteria,
      matches: ranked.map((r) => ({
        ...r.property.toPublicJSON(false),
        matchScore: r.matchScore,
        matchedTags: r.matchedTags,
      })),
    });
  })
);

// GET /api/requests/mine — user's special request follow-up list
router.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    const requests = await SpecialRequest.find({ user: req.user._id })
      .populate('matchedProperties.property', 'title location images price intent propertyType specs amenities')
      .sort({ createdAt: -1 });
    res.json({ success: true, requests });
  })
);

// GET /api/requests/admin — admin inbox of all special requests
router.get(
  '/admin',
  authenticate,
  requireDepartment('customer_support', 'sales_partnerships', 'property_management'),
  asyncHandler(async (_req, res) => {
    const requests = await SpecialRequest.find()
      .populate('user', 'fullName email phone role location')
      .populate('matchedProperties.property', 'title location images price intent propertyType')
      .sort({ createdAt: -1 });
    res.json({ success: true, requests });
  })
);

// POST /api/requests/:id/followup — two-way communication between user & admin on a specific request
router.post(
  '/:id/followup',
  authenticate,
  asyncHandler(async (req, res) => {
    const { message, status } = req.body;
    const reqDoc = await SpecialRequest.findById(req.params.id);
    if (!reqDoc) return res.status(404).json({ success: false, message: 'Special request not found.' });

    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    const isOwner = String(reqDoc.user) === String(req.user._id);
    if (!isAdminOrStaff && !isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    if (message && String(message).trim()) {
      reqDoc.followUps.push({
        sender: req.user._id,
        senderRole: req.user.role,
        senderName: isAdminOrStaff ? 'RENTPRO Admin' : req.user.fullName,
        message: String(message).trim(),
      });
      if (isAdminOrStaff) {
        reqDoc.adminResponse = String(message).trim();
        reqDoc.assignedAdmin = req.user._id;
      }
    }

    if (status && isAdminOrStaff) {
      const valid = ['open', 'in_review', 'options_shared', 'scheduled', 'fulfilled', 'closed'];
      if (valid.includes(status)) reqDoc.status = status;
    }

    await reqDoc.save();

    if (isAdminOrStaff) {
      await notifyUser({
        userId: reqDoc.user,
        title: 'Update on Your Special Request',
        message: `RENTPRO Admin replied: "${(message || status).slice(0, 90)}"`,
        category: 'request',
      });
    } else {
      await notifyAdmins({
        User,
        title: 'User Follow-Up on Special Request',
        message: `${req.user.fullName}: "${String(message || '').slice(0, 90)}"`,
        category: 'request',
      });
    }

    res.json({ success: true, message: 'Follow-up update posted.', request: reqDoc });
  })
);

module.exports = router;
