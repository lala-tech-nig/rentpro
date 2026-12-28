const express = require('express');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { User } = require('../models/User');
const { authenticate, requireDepartment } = require('../middleware/auth');
const { asyncHandler, notifyUser, notifyAdmins } = require('../utils/helpers');

const router = express.Router();

// POST /api/bookings — schedule visit / inspection
router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { propertyId, visitType = 'physical', scheduledDate, timeSlot, attendeesCount = 1, notes = '' } = req.body;
    if (!propertyId || !scheduledDate || !timeSlot) {
      return res.status(400).json({ success: false, message: 'Property, date, and time slot are required.' });
    }
    const prop = await Property.findById(propertyId);
    if (!prop || prop.status !== 'live') {
      return res.status(404).json({ success: false, message: 'Property is not available for inspection booking.' });
    }
    if (String(prop.owner) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot book an inspection on your own listing.' });
    }

    // Check slot conflict
    const conflict = await Booking.findOne({
      property: prop._id,
      scheduledDate,
      timeSlot,
      status: { $in: ['pending', 'confirmed'] },
    });
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'That date & time slot is already booked. Please choose another slot.',
      });
    }

    const booking = await Booking.create({
      property: prop._id,
      requester: req.user._id,
      lister: prop.owner,
      visitType,
      scheduledDate,
      timeSlot,
      attendeesCount: Number(attendeesCount || 1),
      notes,
      status: 'pending',
      history: [{ action: 'created', actorRole: req.user.role, note: `Requested ${visitType} inspection for ${scheduledDate} (${timeSlot})` }],
    });

    await notifyUser({
      userId: prop.owner,
      title: 'New Inspection Request',
      message: `A user requested a ${visitType} inspection for "${prop.title}" on ${scheduledDate} (${timeSlot}).`,
      category: 'booking',
    });
    await notifyAdmins({
      User,
      title: 'New Booking Scheduled',
      message: `Inspection requested for "${prop.title}" on ${scheduledDate} (${timeSlot}).`,
      category: 'booking',
    });

    res.status(201).json({
      success: true,
      message: 'Inspection request submitted! Both the property lister and RENTPRO will manage confirmation.',
      booking,
    });
  })
);

// GET /api/bookings/mine — user's bookings + lister's incoming bookings
router.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    const [asRequester, asLister] = await Promise.all([
      Booking.find({ requester: req.user._id })
        .populate('property', 'title location images price intent propertyType')
        .sort({ createdAt: -1 }),
      Booking.find({ lister: req.user._id })
        .populate('property', 'title location images price intent propertyType')
        .populate('requester', 'fullName email phone')
        .sort({ createdAt: -1 }),
    ]);

    // Anonymize lister info for requester view
    res.json({ success: true, asRequester, asLister });
  })
);

// GET /api/bookings/admin — global booking oversight
router.get(
  '/admin',
  authenticate,
  requireDepartment('verification_ops', 'property_management', 'customer_support'),
  asyncHandler(async (_req, res) => {
    const bookings = await Booking.find()
      .populate('property', 'title location images price intent propertyType')
      .populate('requester', 'fullName email phone')
      .populate('lister', 'fullName email phone')
      .sort({ createdAt: -1 });
    res.json({ success: true, bookings });
  })
);

// PATCH /api/bookings/:id — manage booking (confirm, reschedule, complete, cancel)
router.patch(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate('property', 'title');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    const isLister = String(booking.lister) === String(req.user._id);
    const isRequester = String(booking.requester) === String(req.user._id);
    if (!isAdminOrStaff && !isLister && !isRequester) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this booking.' });
    }

    const { status, scheduledDate, timeSlot, note = '', inspectionOutcome = '' } = req.body;
    const allowed = ['pending', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'no_show'];
    if (status && !allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    if (status === 'rescheduled' && scheduledDate && timeSlot) {
      booking.rescheduleProposal = {
        date: scheduledDate,
        timeSlot,
        reason: note,
        proposedBy: req.user._id,
      };
      booking.scheduledDate = scheduledDate;
      booking.timeSlot = timeSlot;
    }

    if (status) booking.status = status;
    if (isAdminOrStaff && note) booking.adminNotes = note;
    if (isLister && note) booking.listerNotes = note;
    if (inspectionOutcome) booking.inspectionOutcome = inspectionOutcome;

    booking.history.push({
      action: status || 'updated',
      actorRole: req.user.role,
      note: note || `Status changed to ${status}`,
      at: new Date(),
    });
    await booking.save();

    // Notify counterparty
    const notifyTarget = isRequester ? booking.lister : booking.requester;
    await notifyUser({
      userId: notifyTarget,
      title: `Booking ${(status || 'updated').toUpperCase()}`,
      message: `Inspection for "${booking.property.title}" (${booking.scheduledDate} ${booking.timeSlot}) is now ${booking.status}.`,
      category: 'booking',
    });

    res.json({ success: true, message: 'Booking updated successfully.', booking });
  })
);

module.exports = router;
