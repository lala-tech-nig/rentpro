const express = require('express');
const { AdCampaign, Survey, SurveyResponse, EmailCampaign } = require('../models/Marketing');
const { User } = require('../models/User');
const { sendEmail, wrapBrandTemplate } = require('../config/mailer');
const { authenticate, optionalAuth, requireDepartment } = require('../middleware/auth');
const { asyncHandler } = require('../utils/helpers');

const router = express.Router();

function buildAudienceQuery(filters = {}) {
  const query = { status: 'active' };
  if (filters.roles && filters.roles.length) {
    query.role = { $in: filters.roles };
  }
  if (filters.states && filters.states.length) {
    query['location.state'] = { $in: filters.states.map((s) => new RegExp(`^${s}$`, 'i')) };
  }
  if (filters.cities && filters.cities.length) {
    query['location.city'] = { $in: filters.cities.map((c) => new RegExp(`^${c}$`, 'i')) };
  }
  if (filters.emailVerifiedOnly) query.emailVerified = true;
  if (filters.marketingOptInOnly !== false) query.marketingOptIn = true;
  return query;
}

// === PUBLIC / USER-FACING ADS & SURVEYS ===

// GET /api/marketing/ads/active — returns active ads targeted to current user
router.get(
  '/ads/active',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const query = { status: 'active' };
    const ads = await AdCampaign.find(query).sort({ createdAt: -1 }).limit(12);
    const filtered = ads.filter((ad) => {
      if (!req.user) return true;
      const roleMatch = !ad.targeting?.roles?.length || ad.targeting.roles.includes(req.user.role);
      const stateMatch =
        !ad.targeting?.states?.length ||
        ad.targeting.states.some((s) => s.toLowerCase() === (req.user.location?.state || '').toLowerCase());
      return roleMatch && stateMatch;
    });

    // Track impressions asynchronously
    if (filtered.length) {
      AdCampaign.updateMany({ _id: { $in: filtered.map((a) => a._id) } }, { $inc: { impressions: 1 } }).catch(() => {});
    }
    res.json({ success: true, ads: filtered });
  })
);

// POST /api/marketing/ads/:id/click
router.post(
  '/ads/:id/click',
  asyncHandler(async (req, res) => {
    await AdCampaign.updateOne({ _id: req.params.id }, { $inc: { clicks: 1 } });
    res.json({ success: true });
  })
);

// GET /api/marketing/surveys/available — active surveys for logged-in user
router.get(
  '/surveys/available',
  authenticate,
  asyncHandler(async (req, res) => {
    const surveys = await Survey.find({ status: 'active' }).sort({ createdAt: -1 });
    const answered = await SurveyResponse.find({ user: req.user._id }).select('survey').lean();
    const answeredSet = new Set(answered.map((a) => String(a.survey)));

    const eligible = surveys.filter((s) => {
      const roleOk = !s.targeting?.roles?.length || s.targeting.roles.includes(req.user.role);
      const stateOk =
        !s.targeting?.states?.length ||
        s.targeting.states.some((st) => st.toLowerCase() === (req.user.location?.state || '').toLowerCase());
      const verOk = !s.targeting?.verifiedOnly || req.user.emailVerified;
      return roleOk && stateOk && verOk;
    });

    res.json({
      success: true,
      surveys: eligible.map((s) => ({ ...s.toObject(), alreadySubmitted: answeredSet.has(String(s._id)) })),
    });
  })
);

// POST /api/marketing/surveys/:id/respond
router.post(
  '/surveys/:id/respond',
  authenticate,
  asyncHandler(async (req, res) => {
    const survey = await Survey.findById(req.params.id);
    if (!survey || survey.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Survey is not active.' });
    }
    const exists = await SurveyResponse.findOne({ survey: survey._id, user: req.user._id });
    if (exists) {
      return res.status(409).json({ success: false, message: 'You have already submitted this survey.' });
    }
    await SurveyResponse.create({
      survey: survey._id,
      user: req.user._id,
      answers: req.body.answers || [],
    });
    survey.responseCount += 1;
    await survey.save();
    res.status(201).json({ success: true, message: 'Thank you for sharing your feedback!' });
  })
);

// === MARKETING & ADMIN MANAGEMENT ===

// GET /api/marketing/admin/overview
router.get(
  '/admin/overview',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (_req, res) => {
    const [ads, surveys, emailCampaigns] = await Promise.all([
      AdCampaign.find().sort({ createdAt: -1 }),
      Survey.find().sort({ createdAt: -1 }),
      EmailCampaign.find().sort({ createdAt: -1 }),
    ]);

    const totalImpressions = ads.reduce((s, a) => s + (a.impressions || 0), 0);
    const totalClicks = ads.reduce((s, a) => s + (a.clicks || 0), 0);
    const ctr = totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;

    res.json({
      success: true,
      metrics: {
        activeAds: ads.filter((a) => a.status === 'active').length,
        totalImpressions,
        totalClicks,
        ctr,
        activeSurveys: surveys.filter((s) => s.status === 'active').length,
        totalSurveyResponses: surveys.reduce((s, x) => s + (x.responseCount || 0), 0),
        emailsSent: emailCampaigns.reduce((s, e) => s + (e.deliveredCount || 0), 0),
      },
      ads,
      surveys,
      emailCampaigns,
    });
  })
);

// POST /api/marketing/admin/ads
router.post(
  '/admin/ads',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (req, res) => {
    const { title, headline, bodyText, ctaLabel, ctaUrl, imageUrl, placement, budget, targeting, status = 'active' } = req.body;
    if (!title || !headline) {
      return res.status(400).json({ success: false, message: 'Ad title and headline are required.' });
    }
    const ad = await AdCampaign.create({
      title,
      headline,
      bodyText,
      ctaLabel,
      ctaUrl,
      imageUrl,
      placement,
      budget: Number(budget || 0),
      targeting: targeting || { roles: [], states: [] },
      status,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Ad campaign created!', ad });
  })
);

// PATCH /api/marketing/admin/ads/:id
router.patch(
  '/admin/ads/:id',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (req, res) => {
    const ad = await AdCampaign.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found.' });
    res.json({ success: true, message: 'Ad campaign updated.', ad });
  })
);

// POST /api/marketing/admin/surveys
router.post(
  '/admin/surveys',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (req, res) => {
    const { title, description, questions = [], targeting = {}, rewardNote = '' } = req.body;
    if (!title || !questions.length) {
      return res.status(400).json({ success: false, message: 'Survey title and at least one question are required.' });
    }
    const formattedQuestions = questions.map((q, idx) => ({
      questionId: q.questionId || `q${idx + 1}`,
      text: q.text,
      type: q.type || 'single_choice',
      options: Array.isArray(q.options) ? q.options : [],
    }));
    const survey = await Survey.create({
      title,
      description,
      questions: formattedQuestions,
      targeting,
      rewardNote,
      status: 'active',
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Targeted survey launched!', survey });
  })
);

// GET /api/marketing/admin/surveys/:id/results
router.get(
  '/admin/surveys/:id/results',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (req, res) => {
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ success: false, message: 'Survey not found.' });
    const responses = await SurveyResponse.find({ survey: survey._id }).populate('user', 'fullName role location');
    const summary = survey.questions.map((q) => {
      const counts = {};
      const texts = [];
      responses.forEach((r) => {
        const ans = r.answers.find((a) => a.questionId === q.questionId);
        if (!ans) return;
        if (q.type === 'text') texts.push(ans.value);
        else {
          const k = String(ans.value);
          counts[k] = (counts[k] || 0) + 1;
        }
      });
      return { questionId: q.questionId, text: q.text, type: q.type, counts, texts: texts.slice(0, 30) };
    });
    res.json({ success: true, survey, totalResponses: responses.length, summary });
  })
);

// POST /api/marketing/admin/email/preview-audience — estimate filtered user count
router.post(
  '/admin/email/preview-audience',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (req, res) => {
    const query = buildAudienceQuery(req.body.filters || {});
    const count = await User.countDocuments(query);
    const sample = await User.find(query).select('fullName email role location.state').limit(5).lean();
    res.json({ success: true, count, sample });
  })
);

// POST /api/marketing/admin/email/send — run independent email ad or bulk promotion
router.post(
  '/admin/email/send',
  authenticate,
  requireDepartment('marketing'),
  asyncHandler(async (req, res) => {
    const { name, subject, bodyHtml, campaignType = 'bulk_promo', filters = {} } = req.body;
    if (!name || !subject || !bodyHtml) {
      return res.status(400).json({ success: false, message: 'Campaign name, subject, and email body are required.' });
    }

    const query = buildAudienceQuery(filters);
    const recipients = await User.find(query).select('fullName email').limit(500).lean();

    const campaign = await EmailCampaign.create({
      name,
      subject,
      bodyHtml,
      campaignType,
      filters,
      recipientCount: recipients.length,
      status: 'sent',
      sentAt: new Date(),
      createdBy: req.user._id,
    });

    let delivered = 0;
    let simulated = 0;
    let failed = 0;
    const html = wrapBrandTemplate({
      title: subject,
      preheader: name,
      bodyHtml: `${bodyHtml}`,
    });

    // Send in parallel chunks of 10 (in production, push to BullMQ / SQS queue!)
    for (let i = 0; i < recipients.length; i += 10) {
      const batch = recipients.slice(i, i + 10);
      await Promise.all(
        batch.map(async (u) => {
          try {
            const info = await sendEmail({
              to: u.email,
              subject,
              html: html.replace(/\{\{name\}\}/g, u.fullName || 'Valued Member'),
              text: subject,
            });
            delivered += 1;
            if (info && info.simulated) simulated += 1;
          } catch (_e) {
            failed += 1;
          }
        })
      );
    }

    campaign.deliveredCount = delivered;
    campaign.simulatedCount = simulated;
    campaign.failedCount = failed;
    await campaign.save();

    res.status(201).json({
      success: true,
      message: `Campaign sent to ${delivered}/${recipients.length} targeted user(s)${simulated ? ' (dev SMTP preview logged)' : ''}.`,
      campaign,
    });
  })
);

module.exports = router;
