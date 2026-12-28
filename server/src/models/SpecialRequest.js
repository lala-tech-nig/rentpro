const mongoose = require('mongoose');

const specialRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    queryText: { type: String, required: true, maxlength: 1000 },
    parsedCriteria: {
      intent: { type: String, default: '' },
      propertyType: { type: String, default: '' },
      style: { type: String, default: '' },
      bedrooms: { type: Number, default: null },
      bathrooms: { type: Number, default: null },
      locations: [{ type: String }],
      amenities: [{ type: String }],
      minPrice: { type: Number, default: null },
      maxPrice: { type: Number, default: null },
      keywords: [{ type: String }],
    },
    matchedProperties: [
      {
        property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
        matchScore: { type: Number, default: 0 },
        matchedTags: [{ type: String }],
      },
    ],
    matchCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['open', 'in_review', 'options_shared', 'scheduled', 'fulfilled', 'closed'],
      default: 'open',
      index: true,
    },
    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    assignedAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    adminResponse: { type: String, default: '' },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', default: null },
    followUps: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        senderRole: { type: String },
        senderName: { type: String },
        message: { type: String, required: true },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('SpecialRequest', specialRequestSchema);
