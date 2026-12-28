const mongoose = require('mongoose');

const DEPARTMENTS = [
  'executive',
  'finance',
  'marketing',
  'verification_ops',
  'property_management',
  'customer_support',
  'trust_legal',
  'sales_partnerships',
  'product_engineering',
];

const USER_ROLES = ['renter', 'buyer', 'landlord', 'agent', 'staff', 'admin'];

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    device: { type: String, default: 'web' },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'renter', index: true },
    department: { type: String, enum: [...DEPARTMENTS, null], default: null, index: true },
    jobTitle: { type: String, default: '' },
    permissions: [{ type: String }],

    avatar: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 600 },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say', ''], default: '' },
    dateOfBirth: { type: String, default: '' },
    occupation: { type: String, default: '' },
    idType: { type: String, enum: ['nin', 'passport', 'drivers_license', 'voters_card', ''], default: '' },
    idNumberMasked: { type: String, default: '' },

    location: {
      country: { type: String, default: 'Nigeria' },
      state: { type: String, default: '', index: true },
      city: { type: String, default: '', index: true },
      area: { type: String, default: '', index: true },
      address: { type: String, default: '' },
    },

    // For renters / buyers
    preferredLocations: [{ type: String, trim: true }],
    budgetRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
    },

    // For verifying agents
    agentCoverage: {
      states: [{ type: String, trim: true, lowercase: true }],
      cities: [{ type: String, trim: true, lowercase: true }],
      areas: [{ type: String, trim: true, lowercase: true }],
      completedJobs: { type: Number, default: 0 },
      rating: { type: Number, default: 5 },
      isAvailable: { type: Boolean, default: true },
    },

    // Wallet (primarily verifying agents)
    wallet: {
      balance: { type: Number, default: 0, min: 0 },
      pendingWithdrawal: { type: Number, default: 0, min: 0 },
      totalEarned: { type: Number, default: 0, min: 0 },
      totalWithdrawn: { type: Number, default: 0, min: 0 },
      currency: { type: String, default: 'NGN' },
    },

    emailVerified: { type: Boolean, default: false },
    isVerifiedForAutoListing: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['active', 'suspended', 'pending_verification'], default: 'active', index: true },
    suspensionReason: { type: String, default: '' },
    suspendedAt: { type: Date, default: null },

    tokenVersion: { type: Number, default: 0 },
    refreshTokens: { type: [refreshTokenSchema], select: false, default: [] },
    lastLoginAt: { type: Date, default: null },
    marketingOptIn: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, status: 1, 'location.state': 1 });
userSchema.index({ role: 1, 'agentCoverage.states': 1 });
userSchema.index({ role: 1, 'agentCoverage.cities': 1 });

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    role: this.role,
    department: this.department,
    jobTitle: this.jobTitle,
    permissions: this.permissions,
    avatar: this.avatar,
    bio: this.bio,
    gender: this.gender,
    dateOfBirth: this.dateOfBirth,
    occupation: this.occupation,
    idType: this.idType,
    location: this.location,
    preferredLocations: this.preferredLocations,
    budgetRange: this.budgetRange,
    agentCoverage: this.agentCoverage,
    wallet: this.wallet,
    emailVerified: this.emailVerified,
    isVerifiedForAutoListing: this.isVerifiedForAutoListing,
    status: this.status,
    suspensionReason: this.suspensionReason,
    marketingOptIn: this.marketingOptIn,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

module.exports = {
  User: mongoose.model('User', userSchema),
  DEPARTMENTS,
  USER_ROLES,
};
