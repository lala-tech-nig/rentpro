const mongoose = require('mongoose');

const managementMandateSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mandateType: {
      type: String,
      enum: ['landlord_property_management', 'renter_landlord_relations'],
      required: true,
      index: true,
    },
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
    externalPropertySummary: { type: String, default: '' },
    landlordContactNote: { type: String, default: '' },
    plan: {
      type: String,
      enum: [
        'full_management',
        'rent_collection',
        'maintenance_only',
        'tenant_vetting',
        'mediation_and_relations',
        'renewal_negotiation',
      ],
      required: true,
    },
    feePercentage: { type: Number, default: 10 },
    notes: { type: String, default: '', maxlength: 2000 },
    status: {
      type: String,
      enum: ['pending', 'active', 'under_review', 'paused', 'closed'],
      default: 'pending',
      index: true,
    },
    assignedManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updates: [
      {
        authorRole: String,
        authorName: String,
        note: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ManagementMandate', managementMandateSchema);
