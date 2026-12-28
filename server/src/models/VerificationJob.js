const mongoose = require('mongoose');

const verificationJobSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    lister: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Fee credited to the agent wallet upon report/listing approval
    feeAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'NGN' },
    walletCredited: { type: Boolean, default: false },
    walletCreditedAt: { type: Date, default: null },

    targetLocation: {
      state: { type: String, default: '' },
      city: { type: String, default: '' },
      area: { type: String, default: '' },
      exactAddressForAgent: { type: String, default: '' }, // revealed only to assigned agent & admin
    },

    offeredAgents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    declinedBy: [
      {
        agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String, default: '' },
        declinedAt: { type: Date, default: Date.now },
      },
    ],
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    acceptedAt: { type: Date, default: null },

    status: {
      type: String,
      enum: ['pending_agent', 'assigned', 'report_submitted', 'approved', 'rejected', 'cancelled'],
      default: 'pending_agent',
      index: true,
    },

    report: {
      evidenceImages: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
          caption: { type: String, default: '' },
        },
      ],
      matchesListing: { type: Boolean, default: null },
      propertyExists: { type: Boolean, default: true },
      conditionRating: { type: Number, min: 1, max: 5, default: null },
      checklist: {
        photosAccurate: { type: Boolean, default: false },
        locationAccurate: { type: Boolean, default: false },
        amenitiesPresent: { type: Boolean, default: false },
        roomsMatchCount: { type: Boolean, default: false },
        safeEnvironment: { type: Boolean, default: false },
      },
      gpsNote: { type: String, default: '' },
      agentNotes: { type: String, default: '' },
      submittedAt: { type: Date, default: null },
    },

    adminReview: {
      decision: { type: String, enum: ['approved', 'rejected', ''], default: '' },
      message: { type: String, default: '' },
      requiredFixes: [{ type: String }],
      creditAgentOnReject: { type: Boolean, default: false },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

verificationJobSchema.index({ status: 1, offeredAgents: 1 });
verificationJobSchema.index({ status: 1, acceptedBy: 1 });

module.exports = mongoose.model('VerificationJob', verificationJobSchema);
