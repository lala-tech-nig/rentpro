const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lister: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    visitType: { type: String, enum: ['physical', 'virtual'], default: 'physical' },
    scheduledDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    timeSlot: { type: String, required: true }, // e.g. "10:00 AM - 11:00 AM"
    attendeesCount: { type: Number, default: 1, min: 1, max: 10 },
    notes: { type: String, default: '', maxlength: 800 },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'no_show'],
      default: 'pending',
      index: true,
    },
    rescheduleProposal: {
      date: { type: String, default: '' },
      timeSlot: { type: String, default: '' },
      reason: { type: String, default: '' },
      proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    listerNotes: { type: String, default: '' },
    adminNotes: { type: String, default: '' },
    inspectionOutcome: {
      type: String,
      enum: ['', 'interested', 'offer_made', 'not_interested', 'needs_followup'],
      default: '',
    },
    assignedCoordinator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    history: [
      {
        action: { type: String },
        actorRole: { type: String },
        note: { type: String },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.index({ property: 1, scheduledDate: 1, timeSlot: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
