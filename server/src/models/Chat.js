const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['property_inquiry', 'special_request', 'management_desk', 'support'],
      required: true,
      index: true,
    },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },
    specialRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'SpecialRequest', default: null },
    subject: { type: String, default: '' },
    hideIdentities: { type: Boolean, default: true },
    lastMessageText: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    unreadCounts: { type: Map, of: Number, default: {} },
    status: { type: String, enum: ['open', 'closed', 'escalated'], default: 'open' },
  },
  { timestamps: true }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderAlias: { type: String, default: 'Member' },
    senderRole: { type: String, default: 'renter' },
    body: { type: String, required: true, maxlength: 3000 },
    contactMaskApplied: { type: Boolean, default: false },
    attachments: [{ url: String, name: String }],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

module.exports = {
  Conversation: mongoose.model('Conversation', conversationSchema),
  Message: mongoose.model('Message', messageSchema),
};
