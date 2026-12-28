const express = require('express');
const ManagementMandate = require('../models/ManagementMandate');
const Property = require('../models/Property');
const { User } = require('../models/User');
const { authenticate, requireDepartment } = require('../middleware/auth');
const { asyncHandler, notifyAdmins, notifyUser } = require('../utils/helpers');

const router = express.Router();

// POST /api/management — landlord assigns RentPro as property manager OR renter assigns RentPro for landlord relations
router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const {
      mandateType,
      propertyId = null,
      externalPropertySummary = '',
      landlordContactNote = '',
      plan,
      notes = '',
    } = req.body;

    if (!['landlord_property_management', 'renter_landlord_relations'].includes(mandateType)) {
      return res.status(400).json({ success: false, message: 'Invalid mandate type.' });
    }
    if (!plan) {
      return res.status(400).json({ success: false, message: 'Please select a management plan.' });
    }

    const mandate = await ManagementMandate.create({
      requester: req.user._id,
      mandateType,
      property: propertyId || null,
      externalPropertySummary,
      landlordContactNote,
      plan,
      feePercentage: mandateType === 'landlord_property_management' ? 10 : 5,
      notes,
      status: 'pending',
      updates: [
        {
          authorRole: req.user.role,
          authorName: req.user.fullName,
          note: `Mandate requested (${plan.replace(/_/g, ' ')}).`,
        },
      ],
    });

    if (propertyId && mandateType === 'landlord_property_management') {
      await Property.updateOne(
        { _id: propertyId, owner: req.user._id },
        { isManagedByRentPro: true, managementPlan: plan }
      );
    }

    await notifyAdmins({
      User,
      title:
        mandateType === 'landlord_property_management'
          ? 'New Landlord Property Management Request'
          : 'New Renter Relationship Management Request',
      message: `${req.user.fullName} assigned RENTPRO (${plan.replace(/_/g, ' ')}).`,
      category: 'management',
    });

    res.status(201).json({
      success: true,
      message: 'RENTPRO Property Management request submitted! Our management team will onboard you shortly.',
      mandate,
    });
  })
);

// GET /api/management/mine
router.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    const mandates = await ManagementMandate.find({ requester: req.user._id })
      .populate('property', 'title location price intent images')
      .populate('assignedManager', 'fullName jobTitle email')
      .sort({ createdAt: -1 });
    res.json({ success: true, mandates });
  })
);

// GET /api/management/admin
router.get(
  '/admin',
  authenticate,
  requireDepartment('property_management', 'customer_support'),
  asyncHandler(async (_req, res) => {
    const mandates = await ManagementMandate.find()
      .populate('requester', 'fullName email phone role location')
      .populate('property', 'title location price intent status')
      .populate('assignedManager', 'fullName jobTitle email')
      .sort({ createdAt: -1 });
    res.json({ success: true, mandates });
  })
);

// PATCH /api/management/admin/:id
router.patch(
  '/admin/:id',
  authenticate,
  requireDepartment('property_management'),
  asyncHandler(async (req, res) => {
    const { status, assignedManager, note } = req.body;
    const mandate = await ManagementMandate.findById(req.params.id);
    if (!mandate) return res.status(404).json({ success: false, message: 'Mandate not found.' });

    if (status) mandate.status = status;
    if (assignedManager) mandate.assignedManager = assignedManager;
    if (note) {
      mandate.updates.push({
        authorRole: req.user.role,
        authorName: req.user.fullName,
        note,
      });
    }
    await mandate.save();

    await notifyUser({
      userId: mandate.requester,
      title: 'Management Mandate Updated',
      message: note || `Your management mandate is now ${mandate.status}.`,
      category: 'management',
    });

    res.json({ success: true, message: 'Mandate updated.', mandate });
  })
);

module.exports = router;
