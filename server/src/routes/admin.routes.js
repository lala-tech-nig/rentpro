const express = require('express');
const bcrypt = require('bcryptjs');
const { User, DEPARTMENTS } = require('../models/User');
const Property = require('../models/Property');
const VerificationJob = require('../models/VerificationJob');
const Booking = require('../models/Booking');
const SpecialRequest = require('../models/SpecialRequest');
const ManagementMandate = require('../models/ManagementMandate');
const { WithdrawalRequest, WalletTransaction } = require('../models/Wallet');
const { AdCampaign, Survey, EmailCampaign } = require('../models/Marketing');
const { Notification, SupportTicket } = require('../models/Operations');
const { authenticate, requireDepartment, requireRole } = require('../middleware/auth');
const { DEPARTMENT_BLUEPRINTS } = require('../utils/departments');
const { asyncHandler, escapeRegex, notifyUser } = require('../utils/helpers');

const router = express.Router();

// GET /api/admin/overview — Executive KPI Dashboard
router.get(
  '/overview',
  authenticate,
  requireRole('admin', 'staff'),
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      suspendedUsers,
      activeAgents,
      totalStaff,
      liveProperties,
      pendingVerifications,
      openRequests,
      totalBookings,
      pendingWithdrawals,
      activeMandates,
      activeAds,
      activeSurveys,
      openTickets,
      paidWithdrawalsAgg,
      verificationSpendAgg,
      emailCampaignsCount,
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ['renter', 'buyer', 'landlord', 'agent'] } }),
      User.countDocuments({ status: 'suspended' }),
      User.countDocuments({ role: 'agent', status: 'active' }),
      User.countDocuments({ role: { $in: ['admin', 'staff'] } }),
      Property.countDocuments({ status: 'live' }),
      Property.countDocuments({ status: { $in: ['pending_admin_review', 'pending_agent_acceptance', 'agent_assigned', 'verification_submitted'] } }),
      SpecialRequest.countDocuments({ status: { $in: ['open', 'in_review'] } }),
      Booking.countDocuments(),
      WithdrawalRequest.countDocuments({ status: 'pending' }),
      ManagementMandate.countDocuments({ status: { $in: ['pending', 'active'] } }),
      AdCampaign.countDocuments({ status: 'active' }),
      Survey.countDocuments({ status: 'active' }),
      SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      WithdrawalRequest.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      VerificationJob.aggregate([{ $match: { walletCredited: true } }, { $group: { _id: null, total: { $sum: '$feeAmount' } } }]),
      EmailCampaign.countDocuments(),
    ]);

    res.json({
      success: true,
      kpis: {
        totalUsers,
        suspendedUsers,
        activeAgents,
        totalStaff,
        liveProperties,
        pendingVerifications,
        openRequests,
        totalBookings,
        pendingWithdrawals,
        activeMandates,
        activeAds,
        activeSurveys,
        openTickets,
        totalPayoutsApproved: paidWithdrawalsAgg[0]?.total || 0,
        totalVerificationSpend: verificationSpendAgg[0]?.total || 0,
        emailCampaignsCount,
      },
      health: {
        uptimeSeconds: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        nodeVersion: process.version,
        targetScale: '1,000,000+ Concurrent Users Architecture Ready',
      },
    });
  })
);

// GET /api/admin/departments — blueprints + live counts
router.get(
  '/departments',
  authenticate,
  requireRole('admin', 'staff'),
  asyncHandler(async (_req, res) => {
    const staffCounts = await User.aggregate([
      { $match: { role: { $in: ['admin', 'staff'] } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]);
    const ticketCounts = await SupportTicket.aggregate([
      { $match: { status: { $in: ['open', 'in_progress'] } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]);
    const staffMap = Object.fromEntries(staffCounts.map((x) => [x._id, x.count]));
    const ticketMap = Object.fromEntries(ticketCounts.map((x) => [x._id, x.count]));

    const departments = DEPARTMENT_BLUEPRINTS.map((d) => ({
      ...d,
      staffCount: staffMap[d.key] || 0,
      openTickets: ticketMap[d.key] || 0,
    }));

    res.json({ success: true, departments });
  })
);

// GET /api/admin/users — search, filter users & staff
router.get(
  '/users',
  authenticate,
  requireRole('admin', 'staff'),
  asyncHandler(async (req, res) => {
    const { q, role, status, department, limit = 100 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (department) filter.department = department;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }, { 'location.city': rx }, { 'location.state': rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(Math.min(200, Number(limit) || 100));
    res.json({ success: true, users: users.map((u) => u.toSafeJSON()) });
  })
);

// POST /api/admin/staff — create staff account in any department
router.post(
  '/staff',
  authenticate,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { fullName, email, phone, password, department, jobTitle, role = 'staff' } = req.body;
    if (!fullName || !email || !phone || !password || !department) {
      return res.status(400).json({ success: false, message: 'Name, email, phone, password, and department are required.' });
    }
    if (!DEPARTMENTS.includes(department)) {
      return res.status(400).json({ success: false, message: 'Invalid department.' });
    }
    const exists = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (exists) return res.status(409).json({ success: false, message: 'Email already exists.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const staff = await User.create({
      fullName,
      email: String(email).trim().toLowerCase(),
      phone,
      passwordHash,
      role: role === 'admin' ? 'admin' : 'staff',
      department,
      jobTitle: jobTitle || `${department.replace('_', ' ')} Officer`,
      emailVerified: true,
      isVerifiedForAutoListing: true,
      status: 'active',
    });

    res.status(201).json({ success: true, message: 'Staff member created!', staff: staff.toSafeJSON() });
  })
);

// PATCH /api/admin/users/:id/status — suspend / unsuspend user OR staff login immediately
router.patch(
  '/users/:id/status',
  authenticate,
  requireDepartment('trust_legal', 'executive'),
  asyncHandler(async (req, res) => {
    const { status, reason = '' } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be "active" or "suspended".' });
    }
    const target = await User.findById(req.params.id).select('+refreshTokens');
    if (!target) return res.status(404).json({ success: false, message: 'User not found.' });
    if (String(target._id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot suspend your own account.' });
    }

    target.status = status;
    target.suspensionReason = status === 'suspended' ? reason : '';
    target.suspendedAt = status === 'suspended' ? new Date() : null;
    if (status === 'suspended') {
      // Immediately revoke all active JWT sessions & refresh tokens!
      target.tokenVersion = (target.tokenVersion || 0) + 1;
      target.refreshTokens = [];
    }
    await target.save();

    await notifyUser({
      userId: target._id,
      title: status === 'suspended' ? 'Account Suspended' : 'Account Restored',
      message:
        status === 'suspended'
          ? `Your account login has been suspended. ${reason}`
          : 'Your account access has been restored. You can sign in again.',
      category: 'security',
    });

    res.json({
      success: true,
      message:
        status === 'suspended'
          ? `${target.fullName} suspended and all active logins revoked.`
          : `${target.fullName} reactivated successfully.`,
      user: target.toSafeJSON(),
    });
  })
);

// PATCH /api/admin/users/:id/verify-autolist — toggle trusted auto-listing status
router.patch(
  '/users/:id/verify-autolist',
  authenticate,
  requireDepartment('trust_legal', 'verification_ops'),
  asyncHandler(async (req, res) => {
    const { isVerifiedForAutoListing } = req.body;
    const target = await User.findByIdAndUpdate(
      req.params.id,
      { isVerifiedForAutoListing: Boolean(isVerifiedForAutoListing) },
      { new: true }
    );
    if (!target) return res.status(404).json({ success: false, message: 'User not found.' });

    await notifyUser({
      userId: target._id,
      title: isVerifiedForAutoListing ? 'Verified for Auto-Listing!' : 'Auto-Listing Status Changed',
      message: isVerifiedForAutoListing
        ? 'Congratulations! Your future property listings will now publish directly without admin vetting.'
        : 'Your future listings will require standard verification before going live.',
      category: 'verification',
    });

    res.json({
      success: true,
      message: `Auto-listing status updated for ${target.fullName}.`,
      user: target.toSafeJSON(),
    });
  })
);

// GET /api/admin/tickets & POST /api/admin/tickets (department queues)
router.get(
  '/tickets',
  authenticate,
  asyncHandler(async (req, res) => {
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);
    const filter = isAdminOrStaff
      ? req.query.department
        ? { department: req.query.department }
        : {}
      : { user: req.user._id };
    const tickets = await SupportTicket.find(filter)
      .populate('user', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, tickets });
  })
);

router.post(
  '/tickets',
  authenticate,
  asyncHandler(async (req, res) => {
    const { subject, description, department = 'customer_support', priority = 'medium' } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ success: false, message: 'Subject and description are required.' });
    }
    const ticket = await SupportTicket.create({
      user: req.user._id,
      subject,
      description,
      department,
      priority,
    });
    res.status(201).json({ success: true, message: 'Ticket submitted to department queue.', ticket });
  })
);

router.patch(
  '/tickets/:id',
  authenticate,
  requireRole('admin', 'staff'),
  asyncHandler(async (req, res) => {
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      {
        ...(req.body.status ? { status: req.body.status } : {}),
        ...(req.body.resolutionNote ? { resolutionNote: req.body.resolutionNote } : {}),
        assignedTo: req.user._id,
      },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    res.json({ success: true, message: 'Ticket updated.', ticket });
  })
);

// GET /api/admin/notifications — user's personal notification center
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(40);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ success: true, notifications, unreadCount });
  })
);

router.post(
  '/notifications/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true });
  })
);

// GET /api/admin/finance/summary — Finance Department overview
router.get(
  '/finance/summary',
  authenticate,
  requireDepartment('finance'),
  asyncHandler(async (_req, res) => {
    const [txs, withdrawals, mandates] = await Promise.all([
      WalletTransaction.find().populate('user', 'fullName email role').sort({ createdAt: -1 }).limit(100),
      WithdrawalRequest.find().populate('agent', 'fullName email wallet').sort({ createdAt: -1 }).limit(100),
      ManagementMandate.find({ status: 'active' }).populate('property', 'price').lean(),
    ]);
    const totalPending = withdrawals.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amount, 0);
    const totalApproved = withdrawals.filter((w) => w.status === 'approved').reduce((s, w) => s + w.amount, 0);
    const estimatedMgmtRevenue = mandates.reduce((s, m) => s + ((m.property?.price || 0) * (m.feePercentage || 10)) / 100, 0);

    res.json({
      success: true,
      summary: {
        pendingWithdrawalsAmount: totalPending,
        approvedWithdrawalsAmount: totalApproved,
        activeManagedContracts: mandates.length,
        estimatedMgmtRevenue: Math.round(estimatedMgmtRevenue),
      },
      transactions: txs,
      withdrawals,
    });
  })
);

module.exports = router;
