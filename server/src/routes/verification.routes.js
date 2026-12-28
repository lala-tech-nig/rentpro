const express = require('express');
const crypto = require('crypto');
const Property = require('../models/Property');
const VerificationJob = require('../models/VerificationJob');
const { User } = require('../models/User');
const { WalletTransaction } = require('../models/Wallet');
const { authenticate, requireDepartment, requireRole } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { uploadImage } = require('../config/cloudinary');
const { asyncHandler, notifyUser, notifyAdmins } = require('../utils/helpers');
const env = require('../config/env');

const router = express.Router();

// Helper to credit agent wallet safely
async function creditAgentWallet({ agentId, amount, job, adminId, note }) {
  if (!amount || amount <= 0 || job.walletCredited) return null;
  const agent = await User.findByIdAndUpdate(
    agentId,
    {
      $inc: {
        'wallet.balance': amount,
        'wallet.totalEarned': amount,
        'agentCoverage.completedJobs': 1,
      },
    },
    { new: true }
  );
  if (!agent) return null;

  const ref = `VRF-${String(job._id).slice(-6).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const tx = await WalletTransaction.create({
    user: agent._id,
    type: 'verification_credit',
    direction: 'credit',
    amount,
    currency: job.currency || env.defaultCurrency,
    balanceAfter: agent.wallet.balance,
    description: note || `Verification reward for property inspection`,
    reference: ref,
    relatedJob: job._id,
    createdBy: adminId,
  });

  job.walletCredited = true;
  job.walletCreditedAt = new Date();
  await job.save();

  await notifyUser({
    userId: agent._id,
    title: 'Wallet Credited!',
    message: `Your wallet has been credited with ${job.currency || 'NGN'} ${amount.toLocaleString()} for completing verification.`,
    category: 'wallet',
  });
  return tx;
}

// GET /api/verifications/admin/queue — pending listings & active jobs
router.get(
  '/admin/queue',
  authenticate,
  requireDepartment('verification_ops', 'trust_legal'),
  asyncHandler(async (_req, res) => {
    const [pendingProperties, jobs] = await Promise.all([
      Property.find({
        status: {
          $in: ['pending_admin_review', 'pending_agent_acceptance', 'agent_assigned', 'verification_submitted'],
        },
      })
        .populate('owner', 'fullName email phone isVerifiedForAutoListing location')
        .sort({ createdAt: -1 }),
      VerificationJob.find()
        .populate('property', 'title location images price intent propertyType status specs amenities')
        .populate('lister', 'fullName email phone')
        .populate('acceptedBy', 'fullName email phone location agentCoverage')
        .populate('offeredAgents', 'fullName email location agentCoverage')
        .sort({ createdAt: -1 }),
    ]);

    res.json({
      success: true,
      pendingProperties: pendingProperties.map((p) => p.toPublicJSON(true)),
      jobs,
    });
  })
);

// GET /api/verifications/admin/matching-agents?state=Lagos&city=Lekki&area=Ajah
router.get(
  '/admin/matching-agents',
  authenticate,
  requireDepartment('verification_ops'),
  asyncHandler(async (req, res) => {
    const state = String(req.query.state || '').trim().toLowerCase();
    const city = String(req.query.city || '').trim().toLowerCase();
    const area = String(req.query.area || '').trim().toLowerCase();

    const agents = await User.find({ role: 'agent', status: 'active' }).select(
      'fullName email phone location agentCoverage wallet'
    );

    const scored = agents
      .map((a) => {
        const covStates = (a.agentCoverage?.states || []).map((s) => s.toLowerCase());
        const covCities = (a.agentCoverage?.cities || []).map((s) => s.toLowerCase());
        const covAreas = (a.agentCoverage?.areas || []).map((s) => s.toLowerCase());
        const locState = (a.location?.state || '').toLowerCase();
        const locCity = (a.location?.city || '').toLowerCase();
        const locArea = (a.location?.area || '').toLowerCase();

        let matchScore = 0;
        if (area && (covAreas.includes(area) || locArea.includes(area))) matchScore += 50;
        if (city && (covCities.includes(city) || locCity.includes(city))) matchScore += 30;
        if (state && (covStates.includes(state) || locState.includes(state))) matchScore += 20;

        return {
          ...a.toSafeJSON(),
          matchScore,
          locationMatched: matchScore > 0,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    res.json({ success: true, agents: scored });
  })
);

// POST /api/verifications/admin/dispatch — send listing to location-matched agents with admin-set fee
router.post(
  '/admin/dispatch',
  authenticate,
  requireDepartment('verification_ops'),
  asyncHandler(async (req, res) => {
    const { propertyId, agentIds = [], feeAmount } = req.body;
    const prop = await Property.findById(propertyId);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found.' });

    const fee = Number(feeAmount !== undefined ? feeAmount : env.defaultVerificationFee);
    if (Number.isNaN(fee) || fee < 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid verification fee price.' });
    }

    let targets = Array.isArray(agentIds) ? agentIds.filter(Boolean) : [];
    if (!targets.length) {
      // Automatically match all active agents in the property's state/city/area
      const agents = await User.find({ role: 'agent', status: 'active' });
      const pState = prop.location.state.toLowerCase();
      const pCity = prop.location.city.toLowerCase();
      targets = agents
        .filter((a) => {
          const all = [
            ...(a.agentCoverage?.states || []),
            ...(a.agentCoverage?.cities || []),
            a.location?.state || '',
            a.location?.city || '',
          ].map((x) => x.toLowerCase());
          return all.includes(pState) || all.includes(pCity);
        })
        .map((a) => a._id);

      if (!targets.length) {
        targets = agents.map((a) => a._id);
      }
    }

    if (!targets.length) {
      return res.status(400).json({ success: false, message: 'No active verifying agents available to dispatch.' });
    }

    let job = await VerificationJob.findOne({
      property: prop._id,
      status: { $in: ['pending_agent', 'assigned'] },
    });

    if (job) {
      const existingSet = new Set(job.offeredAgents.map(String));
      targets.forEach((id) => existingSet.add(String(id)));
      job.offeredAgents = Array.from(existingSet);
      job.feeAmount = fee;
      job.status = job.acceptedBy ? 'assigned' : 'pending_agent';
      await job.save();
    } else {
      job = await VerificationJob.create({
        property: prop._id,
        lister: prop.owner,
        createdByAdmin: req.user._id,
        feeAmount: fee,
        currency: prop.currency || env.defaultCurrency,
        targetLocation: {
          state: prop.location.state,
          city: prop.location.city,
          area: prop.location.area,
          exactAddressForAgent: `${prop.privateDetails?.houseNumber || ''} ${prop.privateDetails?.exactAddress || prop.location.area}`.trim(),
        },
        offeredAgents: targets,
        status: 'pending_agent',
      });
    }

    prop.status = 'pending_agent_acceptance';
    await prop.save();

    await Promise.all(
      targets.map((agentId) =>
        notifyUser({
          userId: agentId,
          title: 'New Verification Job Offer',
          message: `Verify "${prop.title}" in ${prop.location.area}, ${prop.location.city} — Fee: ${job.currency} ${fee.toLocaleString()}.`,
          category: 'verification',
          metadata: { jobId: job._id },
        })
      )
    );

    res.status(201).json({
      success: true,
      message: `Verification job dispatched to ${targets.length} agent(s) at ${job.currency} ${fee.toLocaleString()}.`,
      job,
    });
  })
);

// GET /api/verifications/agent/jobs — offers & accepted jobs for logged-in agent
router.get(
  '/agent/jobs',
  authenticate,
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const uid = req.user._id;
    const [pendingOffers, activeJobs, completedJobs] = await Promise.all([
      VerificationJob.find({
        status: 'pending_agent',
        offeredAgents: uid,
        'declinedBy.agent': { $ne: uid },
      })
        .populate('property', 'title location images intent propertyType price specs amenities description')
        .sort({ createdAt: -1 }),
      VerificationJob.find({
        acceptedBy: uid,
        status: { $in: ['assigned', 'report_submitted'] },
      })
        .populate('property', 'title location images intent propertyType price specs amenities description privateDetails')
        .sort({ updatedAt: -1 }),
      VerificationJob.find({
        acceptedBy: uid,
        status: { $in: ['approved', 'rejected'] },
      })
        .populate('property', 'title location images intent propertyType price')
        .sort({ updatedAt: -1 }),
    ]);

    res.json({ success: true, pendingOffers, activeJobs, completedJobs });
  })
);

// POST /api/verifications/agent/:jobId/accept — claim job atomically
router.post(
  '/agent/:jobId/accept',
  authenticate,
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const job = await VerificationJob.findOneAndUpdate(
      {
        _id: req.params.jobId,
        status: 'pending_agent',
        acceptedBy: null,
      },
      {
        $set: {
          acceptedBy: req.user._id,
          acceptedAt: new Date(),
          status: 'assigned',
        },
      },
      { new: true }
    ).populate('property', 'title owner location');

    if (!job) {
      return res.status(409).json({
        success: false,
        message: 'This job is no longer available (already accepted by another agent or cancelled).',
      });
    }

    await Property.updateOne({ _id: job.property._id }, { status: 'agent_assigned' });
    await notifyAdmins({
      User,
      title: 'Verification Job Accepted',
      message: `${req.user.fullName} accepted verification for "${job.property.title}".`,
      category: 'verification',
    });

    res.json({
      success: true,
      message: 'Job accepted! It is now listed in your Agent Dashboard.',
      job,
    });
  })
);

// POST /api/verifications/agent/:jobId/decline — keeps job pending_agent until another agent accepts!
router.post(
  '/agent/:jobId/decline',
  authenticate,
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const job = await VerificationJob.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
    if (job.status !== 'pending_agent') {
      return res.status(400).json({ success: false, message: 'Only pending jobs can be declined.' });
    }

    const alreadyDeclined = job.declinedBy.some((d) => String(d.agent) === String(req.user._id));
    if (!alreadyDeclined) {
      job.declinedBy.push({
        agent: req.user._id,
        reason: String(req.body.reason || 'Unavailable'),
        declinedAt: new Date(),
      });
    }
    // IMPORTANT: job remains 'pending_agent' until an agent accepts it!
    await job.save();

    await notifyAdmins({
      User,
      title: 'Agent Declined Verification Offer',
      message: `${req.user.fullName} declined a verification job. Job remains PENDING until another agent accepts.`,
      category: 'verification',
    });

    res.json({
      success: true,
      message: 'Offer declined. The job remains pending for other verifying agents.',
    });
  })
);

// POST /api/verifications/agent/:jobId/report — upload evidence photos & confirm listing accuracy
router.post(
  '/agent/:jobId/report',
  authenticate,
  requireRole('agent', 'admin'),
  upload.array('evidence', 8),
  asyncHandler(async (req, res) => {
    const job = await VerificationJob.findById(req.params.jobId).populate('property', 'title');
    if (!job) return res.status(404).json({ success: false, message: 'Verification job not found.' });
    if (String(job.acceptedBy) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the assigned agent can submit this report.' });
    }

    let uploaded = [];
    if (req.files && req.files.length) {
      uploaded = await Promise.all(req.files.map((f) => uploadImage(f, 'verification-evidence')));
    }
    const existingUrls = req.body.evidenceUrls
      ? (Array.isArray(req.body.evidenceUrls) ? req.body.evidenceUrls : JSON.parse(req.body.evidenceUrls || '[]')).map((u) =>
          typeof u === 'string' ? { url: u } : u
        )
      : [];
    const allEvidence = [...existingUrls, ...uploaded.map((u) => ({ url: u.url, publicId: u.publicId }))];

    if (!allEvidence.length) {
      return res.status(400).json({
        success: false,
        message: 'At least one picture evidence photo is required to prove you visited the property.',
      });
    }

    const checklistRaw =
      typeof req.body.checklist === 'string' ? JSON.parse(req.body.checklist) : req.body.checklist || {};

    job.report = {
      evidenceImages: allEvidence,
      matchesListing: String(req.body.matchesListing) === 'true' || req.body.matchesListing === true,
      propertyExists: req.body.propertyExists === undefined ? true : String(req.body.propertyExists) !== 'false',
      conditionRating: Number(req.body.conditionRating || 4),
      checklist: {
        photosAccurate: Boolean(checklistRaw.photosAccurate),
        locationAccurate: Boolean(checklistRaw.locationAccurate),
        amenitiesPresent: Boolean(checklistRaw.amenitiesPresent),
        roomsMatchCount: Boolean(checklistRaw.roomsMatchCount),
        safeEnvironment: Boolean(checklistRaw.safeEnvironment),
      },
      gpsNote: String(req.body.gpsNote || ''),
      agentNotes: String(req.body.agentNotes || ''),
      submittedAt: new Date(),
    };
    job.status = 'report_submitted';
    await job.save();

    await Property.updateOne({ _id: job.property._id }, { status: 'verification_submitted' });
    await notifyAdmins({
      User,
      title: 'Verification Report Submitted',
      message: `${req.user.fullName} submitted evidence for "${job.property.title}". Ready for Admin approval.`,
      category: 'verification',
      metadata: { jobId: job._id },
    });

    res.json({
      success: true,
      message: 'Verification report & photo evidence submitted to Admin for final decision!',
      job,
    });
  })
);

// POST /api/verifications/admin/:jobId/review — approve (live + credit wallet) OR decline (return to lister with message)
router.post(
  '/admin/:jobId/review',
  authenticate,
  requireDepartment('verification_ops', 'trust_legal'),
  asyncHandler(async (req, res) => {
    const { decision, message = '', requiredFixes = [], creditAgentOnReject = false } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be "approved" or "rejected".' });
    }
    const job = await VerificationJob.findById(req.params.jobId).populate('property');
    if (!job) return res.status(404).json({ success: false, message: 'Verification job not found.' });

    const prop = job.property;
    const fixesArr = Array.isArray(requiredFixes)
      ? requiredFixes.filter(Boolean)
      : String(requiredFixes || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

    job.adminReview = {
      decision,
      message: String(message || ''),
      requiredFixes: fixesArr,
      creditAgentOnReject: Boolean(creditAgentOnReject),
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    };
    job.status = decision;
    await job.save();

    let walletTx = null;
    if (decision === 'approved') {
      prop.status = 'live';
      prop.isVerified = true;
      prop.verifiedAt = new Date();
      prop.publishedAt = new Date();
      prop.adminRejectionReason = '';
      prop.adminRejectionFixes = [];
      await prop.save();

      if (job.acceptedBy) {
        walletTx = await creditAgentWallet({
          agentId: job.acceptedBy,
          amount: job.feeAmount,
          job,
          adminId: req.user._id,
          note: `Verified & approved listing: ${prop.title}`,
        });
      }

      await notifyUser({
        userId: prop.owner,
        title: 'Property Approved & LIVE!',
        message: `"${prop.title}" passed verification and is now visible to all RENTPRO users.`,
        category: 'property',
      });
    } else {
      prop.status = 'rejected';
      prop.adminRejectionReason = String(message || 'Property did not meet verification requirements.');
      prop.adminRejectionFixes = fixesArr;
      await prop.save();

      if (creditAgentOnReject && job.acceptedBy) {
        walletTx = await creditAgentWallet({
          agentId: job.acceptedBy,
          amount: job.feeAmount,
          job,
          adminId: req.user._id,
          note: `Field verification completed (listing declined): ${prop.title}`,
        });
      }

      await notifyUser({
        userId: prop.owner,
        title: 'Listing Needs Adjustment',
        message: `"${prop.title}" was declined: ${prop.adminRejectionReason}. Please update and resubmit.`,
        category: 'verification',
      });
    }

    res.json({
      success: true,
      message:
        decision === 'approved'
          ? 'Property approved and published LIVE! Agent wallet credited.'
          : 'Property declined and returned to lister with adjustment message.',
      job,
      walletTx,
    });
  })
);

// POST /api/verifications/admin/property/:propertyId/direct-decision — fast-track reject/approve before dispatch
router.post(
  '/admin/property/:propertyId/direct-decision',
  authenticate,
  requireDepartment('verification_ops', 'trust_legal'),
  asyncHandler(async (req, res) => {
    const { decision, message = '', requiredFixes = [] } = req.body;
    const prop = await Property.findById(req.params.propertyId);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found.' });

    if (decision === 'approved') {
      prop.status = 'live';
      prop.isVerified = true;
      prop.verifiedAt = new Date();
      prop.publishedAt = new Date();
      prop.adminRejectionReason = '';
      prop.adminRejectionFixes = [];
      await prop.save();
      await notifyUser({
        userId: prop.owner,
        title: 'Listing Approved & LIVE!',
        message: `"${prop.title}" has been approved by Admin and is now live.`,
        category: 'property',
      });
      return res.json({ success: true, message: 'Listing approved and published live!', property: prop.toPublicJSON(true) });
    }

    const fixesArr = Array.isArray(requiredFixes)
      ? requiredFixes.filter(Boolean)
      : String(requiredFixes || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
    prop.status = 'rejected';
    prop.adminRejectionReason = String(message || 'Please review listing details and resubmit.');
    prop.adminRejectionFixes = fixesArr;
    await prop.save();
    await notifyUser({
      userId: prop.owner,
      title: 'Listing Returned for Updates',
      message: `"${prop.title}" was declined: ${prop.adminRejectionReason}`,
      category: 'verification',
    });
    res.json({ success: true, message: 'Listing returned to lister with feedback.', property: prop.toPublicJSON(true) });
  })
);

module.exports = router;
