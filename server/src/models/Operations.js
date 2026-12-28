const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: {
      type: String,
      enum: ['property', 'verification', 'booking', 'wallet', 'request', 'management', 'marketing', 'security', 'system'],
      default: 'system',
    },
    link: { type: String, default: '' },
    isRead: { type: Boolean, default: false, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const supportTicketSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    department: {
      type: String,
      enum: ['customer_support', 'trust_legal', 'sales_partnerships', 'finance', 'verification_ops', 'property_management', 'product_engineering'],
      default: 'customer_support',
      index: true,
    },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open', index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNote: { type: String, default: '' },
  },
  { timestamps: true }
);

const savedPropertySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  },
  { timestamps: true }
);
savedPropertySchema.index({ user: 1, property: 1 }, { unique: true });

module.exports = {
  Notification: mongoose.model('Notification', notificationSchema),
  SupportTicket: mongoose.model('SupportTicket', supportTicketSchema),
  SavedProperty: mongoose.model('SavedProperty', savedPropertySchema),
};
