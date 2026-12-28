const mongoose = require('mongoose');

const adCampaignSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    headline: { type: String, required: true },
    bodyText: { type: String, default: '' },
    ctaLabel: { type: String, default: 'Explore Now' },
    ctaUrl: { type: String, default: '#discover' },
    imageUrl: { type: String, default: '' },
    placement: {
      type: String,
      enum: ['hero_banner', 'feed_inline', 'sidebar_card', 'sponsored_listing'],
      default: 'feed_inline',
    },
    sponsoredProperty: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
    targeting: {
      roles: [{ type: String }],
      states: [{ type: String }],
      cities: [{ type: String }],
    },
    budget: { type: Number, default: 0 },
    spend: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'active', 'paused', 'completed'], default: 'active', index: true },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const surveyQuestionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    text: { type: String, required: true },
    type: { type: String, enum: ['single_choice', 'rating', 'text'], default: 'single_choice' },
    options: [{ type: String }],
  },
  { _id: false }
);

const surveySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    questions: { type: [surveyQuestionSchema], default: [] },
    targeting: {
      roles: [{ type: String }],
      states: [{ type: String }],
      verifiedOnly: { type: Boolean, default: false },
    },
    rewardNote: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'active', 'closed'], default: 'active', index: true },
    responseCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const surveyResponseSchema = new mongoose.Schema(
  {
    survey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    answers: [
      {
        questionId: String,
        value: mongoose.Schema.Types.Mixed,
      },
    ],
  },
  { timestamps: true }
);
surveyResponseSchema.index({ survey: 1, user: 1 }, { unique: true });

const emailCampaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true },
    bodyHtml: { type: String, required: true },
    campaignType: { type: String, enum: ['independent_ad', 'bulk_promo', 'newsletter', 'survey_invite'], default: 'bulk_promo' },
    filters: {
      roles: [{ type: String }],
      states: [{ type: String }],
      cities: [{ type: String }],
      emailVerifiedOnly: { type: Boolean, default: false },
      marketingOptInOnly: { type: Boolean, default: true },
    },
    recipientCount: { type: Number, default: 0 },
    deliveredCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    simulatedCount: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'scheduled', 'sent', 'failed'], default: 'draft' },
    sentAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = {
  AdCampaign: mongoose.model('AdCampaign', adCampaignSchema),
  Survey: mongoose.model('Survey', surveySchema),
  SurveyResponse: mongoose.model('SurveyResponse', surveyResponseSchema),
  EmailCampaign: mongoose.model('EmailCampaign', emailCampaignSchema),
};
