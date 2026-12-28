const express = require('express');
const crypto = require('crypto');
const { User } = require('../models/User');
const { WalletTransaction, WithdrawalRequest } = require('../models/Wallet');
const { authenticate, requireDepartment, requireRole } = require('../middleware/auth');
const { asyncHandler, notifyUser, notifyAdmins } = require('../utils/helpers');

const router = express.Router();

// GET /api/wallet/me — agent wallet summary, ledger & withdrawals
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const [transactions, withdrawals] = await Promise.all([
      WalletTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100),
      WithdrawalRequest.find({ agent: req.user._id }).sort({ createdAt: -1 }).limit(50),
    ]);
    res.json({
      success: true,
      wallet: req.user.wallet,
      transactions,
      withdrawals,
    });
  })
);

// POST /api/wallet/withdraw — agent initiates withdrawal request
router.post(
  '/withdraw',
  authenticate,
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const { amount, bankName, accountNumber, accountName } = req.body;
    const reqAmount = Number(amount);
    if (!reqAmount || reqAmount < 100) {
      return res.status(400).json({ success: false, message: 'Minimum withdrawal amount is 100.' });
    }
    if (!bankName || !accountNumber || !accountName) {
      return res.status(400).json({ success: false, message: 'Bank name, account number, and account name are required.' });
    }

    // Atomic debit-and-hold guard to prevent race-condition double withdrawals
    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user._id, 'wallet.balance': { $gte: reqAmount } },
      {
        $inc: {
          'wallet.balance': -reqAmount,
          'wallet.pendingWithdrawal': reqAmount,
        },
      },
      { new: true }
    );
    if (!updatedUser) {
      return res.status(400).json({ success: false, message: 'Insufficient available wallet balance.' });
    }

    const wr = await WithdrawalRequest.create({
      agent: req.user._id,
      amount: reqAmount,
      currency: updatedUser.wallet.currency || 'NGN',
      bankDetails: { bankName, accountNumber, accountName },
      status: 'pending',
    });

    await WalletTransaction.create({
      user: req.user._id,
      type: 'withdrawal_hold',
      direction: 'debit',
      amount: reqAmount,
      currency: wr.currency,
      balanceAfter: updatedUser.wallet.balance,
      description: `Withdrawal requested to ${bankName} (${accountNumber})`,
      reference: `WDR-HOLD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      relatedWithdrawal: wr._id,
    });

    await notifyAdmins({
      User,
      title: 'New Agent Payout Request',
      message: `${req.user.fullName} requested ${wr.currency} ${reqAmount.toLocaleString()} payout.`,
      category: 'wallet',
    });

    res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted! Finance will review and process your payout shortly.',
      withdrawal: wr,
      wallet: updatedUser.wallet,
    });
  })
);

// GET /api/wallet/admin/withdrawals — finance / admin list
router.get(
  '/admin/withdrawals',
  authenticate,
  requireDepartment('finance'),
  asyncHandler(async (_req, res) => {
    const [withdrawals, transactions] = await Promise.all([
      WithdrawalRequest.find()
        .populate('agent', 'fullName email phone wallet location')
        .populate('processedBy', 'fullName role department')
        .sort({ createdAt: -1 }),
      WalletTransaction.find().populate('user', 'fullName email role').sort({ createdAt: -1 }).limit(150),
    ]);
    res.json({ success: true, withdrawals, transactions });
  })
);

// POST /api/wallet/admin/withdrawals/:id/process — approve payout OR decline with reason & refund!
router.post(
  '/admin/withdrawals/:id/process',
  authenticate,
  requireDepartment('finance'),
  asyncHandler(async (req, res) => {
    const { decision, declineReason = '', payoutReference = '' } = req.body;
    if (!['approved', 'declined'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be "approved" or "declined".' });
    }
    if (decision === 'declined' && !String(declineReason).trim()) {
      return res.status(400).json({ success: false, message: 'A reason is required when declining a withdrawal.' });
    }

    const wr = await WithdrawalRequest.findById(req.params.id);
    if (!wr) return res.status(404).json({ success: false, message: 'Withdrawal request not found.' });
    if (wr.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Withdrawal already ${wr.status}.` });
    }

    wr.status = decision;
    wr.processedBy = req.user._id;
    wr.processedAt = new Date();

    if (decision === 'approved') {
      wr.payoutReference = payoutReference || `PAY-${Date.now().toString(36).toUpperCase()}`;
      await wr.save();

      const agent = await User.findByIdAndUpdate(
        wr.agent,
        {
          $inc: {
            'wallet.pendingWithdrawal': -wr.amount,
            'wallet.totalWithdrawn': wr.amount,
          },
        },
        { new: true }
      );

      await WalletTransaction.create({
        user: wr.agent,
        type: 'withdrawal_paid',
        direction: 'debit',
        amount: wr.amount,
        currency: wr.currency,
        balanceAfter: agent ? agent.wallet.balance : 0,
        description: `Payout approved & sent (Ref: ${wr.payoutReference})`,
        reference: `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        relatedWithdrawal: wr._id,
        createdBy: req.user._id,
      });

      await notifyUser({
        userId: wr.agent,
        title: 'Payout Approved!',
        message: `Your withdrawal of ${wr.currency} ${wr.amount.toLocaleString()} has been approved. Ref: ${wr.payoutReference}`,
        category: 'wallet',
      });
    } else {
      wr.declineReason = String(declineReason).trim();
      await wr.save();

      // Refund held balance back to agent wallet
      const agent = await User.findByIdAndUpdate(
        wr.agent,
        {
          $inc: {
            'wallet.pendingWithdrawal': -wr.amount,
            'wallet.balance': wr.amount,
          },
        },
        { new: true }
      );

      await WalletTransaction.create({
        user: wr.agent,
        type: 'withdrawal_refund',
        direction: 'credit',
        amount: wr.amount,
        currency: wr.currency,
        balanceAfter: agent ? agent.wallet.balance : 0,
        description: `Withdrawal declined & refunded: ${wr.declineReason}`,
        reference: `REF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        relatedWithdrawal: wr._id,
        createdBy: req.user._id,
      });

      await notifyUser({
        userId: wr.agent,
        title: 'Withdrawal Declined',
        message: `Your withdrawal of ${wr.currency} ${wr.amount.toLocaleString()} was declined: ${wr.declineReason}. Funds returned to your wallet.`,
        category: 'wallet',
      });
    }

    res.json({
      success: true,
      message: decision === 'approved' ? 'Payout approved successfully.' : 'Withdrawal declined and funds refunded to agent wallet.',
      withdrawal: wr,
    });
  })
);

module.exports = router;
