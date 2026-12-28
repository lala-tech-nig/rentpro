const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['verification_credit', 'withdrawal_hold', 'withdrawal_paid', 'withdrawal_refund', 'bonus', 'adjustment'],
      required: true,
    },
    direction: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'NGN' },
    balanceAfter: { type: Number, required: true, min: 0 },
    description: { type: String, required: true },
    reference: { type: String, required: true, unique: true },
    relatedJob: { type: mongoose.Schema.Types.ObjectId, ref: 'VerificationJob', default: null },
    relatedWithdrawal: { type: mongoose.Schema.Types.ObjectId, ref: 'WithdrawalRequest', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const withdrawalRequestSchema = new mongoose.Schema(
  {
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 100 },
    currency: { type: String, default: 'NGN' },
    bankDetails: {
      bankName: { type: String, required: true, trim: true },
      accountNumber: { type: String, required: true, trim: true },
      accountName: { type: String, required: true, trim: true },
    },
    status: { type: String, enum: ['pending', 'approved', 'declined'], default: 'pending', index: true },
    declineReason: { type: String, default: '' },
    payoutReference: { type: String, default: '' },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    processedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = {
  WalletTransaction: mongoose.model('WalletTransaction', walletTransactionSchema),
  WithdrawalRequest: mongoose.model('WithdrawalRequest', withdrawalRequestSchema),
};
