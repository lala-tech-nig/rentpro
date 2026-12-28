const express = require('express');
const { Conversation, Message } = require('../models/Chat');
const Property = require('../models/Property');
const { authenticate } = require('../middleware/auth');
const { asyncHandler, maskContactInfo, notifyUser } = require('../utils/helpers');

const router = express.Router();

// POST /api/chats/property/:propertyId — open/get anonymized chat with property poster
router.post(
  '/property/:propertyId',
  authenticate,
  asyncHandler(async (req, res) => {
    const prop = await Property.findById(req.params.propertyId);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found.' });
    if (String(prop.owner) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot start an inquiry chat on your own listing.' });
    }

    let conv = await Conversation.findOne({
      type: 'property_inquiry',
      property: prop._id,
      participants: { $all: [req.user._id, prop.owner] },
    });

    if (!conv) {
      conv = await Conversation.create({
        type: 'property_inquiry',
        property: prop._id,
        participants: [req.user._id, prop.owner],
        subject: `Inquiry: ${prop.title}`,
        hideIdentities: true,
        lastMessageText: 'Conversation started',
      });
    }

    res.json({ success: true, conversation: conv });
  })
);

// GET /api/chats — list user's conversations
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    const query = isAdminOrStaff
      ? { $or: [{ participants: req.user._id }, { type: 'special_request' }, { type: 'support' }] }
      : { participants: req.user._id };

    const conversations = await Conversation.find(query)
      .populate('property', 'title location images price intent')
      .sort({ lastMessageAt: -1 })
      .limit(80);

    res.json({ success: true, conversations });
  })
);

// GET /api/chats/:id/messages
router.get(
  '/:id/messages',
  authenticate,
  asyncHandler(async (req, res) => {
    const conv = await Conversation.findById(req.params.id).populate('property', 'title location images price owner');
    if (!conv) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const isParticipant = conv.participants.some((p) => String(p) === String(req.user._id));
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    if (!isParticipant && !isAdminOrStaff) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this chat.' });
    }

    const messages = await Message.find({ conversation: conv._id }).sort({ createdAt: 1 }).limit(200);
    res.json({
      success: true,
      conversation: conv,
      messages: messages.map((m) => ({
        id: m._id,
        body: m.body,
        senderAlias: m.senderAlias,
        senderRole: m.senderRole,
        isMine: String(m.sender) === String(req.user._id),
        contactMaskApplied: m.contactMaskApplied,
        createdAt: m.createdAt,
      })),
    });
  })
);

// POST /api/chats/:id/messages
router.post(
  '/:id/messages',
  authenticate,
  asyncHandler(async (req, res) => {
    const { body } = req.body;
    if (!body || !String(body).trim()) {
      return res.status(400).json({ success: false, message: 'Message text is required.' });
    }
    const conv = await Conversation.findById(req.params.id).populate('property', 'title owner');
    if (!conv) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const isParticipant = conv.participants.some((p) => String(p) === String(req.user._id));
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    if (!isParticipant && !isAdminOrStaff) {
      return res.status(403).json({ success: false, message: 'Not authorized to post in this chat.' });
    }

    let finalBody = String(body).trim();
    let masked = false;
    if (conv.hideIdentities && !isAdminOrStaff) {
      const result = maskContactInfo(finalBody);
      finalBody = result.text;
      masked = result.applied;
    }

    let alias = req.user.fullName;
    if (conv.hideIdentities) {
      if (isAdminOrStaff) alias = 'RENTPRO Admin';
      else if (conv.property && String(conv.property.owner) === String(req.user._id)) alias = 'Property Lister';
      else alias = 'Prospective Tenant/Buyer';
    }

    const msg = await Message.create({
      conversation: conv._id,
      sender: req.user._id,
      senderAlias: alias,
      senderRole: req.user.role,
      body: finalBody,
      contactMaskApplied: masked,
      readBy: [req.user._id],
    });

    conv.lastMessageText = finalBody.slice(0, 120);
    conv.lastMessageAt = new Date();
    await conv.save();

    // Notify other participants
    const others = conv.participants.filter((p) => String(p) !== String(req.user._id));
    await Promise.all(
      others.map((uid) =>
        notifyUser({
          userId: uid,
          title: `New message (${conv.subject || 'Inquiry'})`,
          message: `${alias}: ${finalBody.slice(0, 90)}`,
          category: 'system',
        })
      )
    );

    res.status(201).json({
      success: true,
      warning: masked ? 'Phone numbers/emails were hidden to protect privacy until inspection approval.' : '',
      message: {
        id: msg._id,
        body: msg.body,
        senderAlias: msg.senderAlias,
        senderRole: msg.senderRole,
        isMine: true,
        contactMaskApplied: msg.contactMaskApplied,
        createdAt: msg.createdAt,
      },
    });
  })
);

module.exports = router;
