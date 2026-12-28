const express = require('express');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { User } = require('../models/User');
const Otp = require('../models/Otp');
const { sendOtpEmail } = require('../config/mailer');
const {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  generateOtpCode,
  parseDurationMs,
} = require('../utils/tokens');
const { asyncHandler, notifyUser } = require('../utils/helpers');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'strict' : 'lax',
  path: '/',
};

async function issueOtp(user, purpose) {
  const existing = await Otp.findOne({ email: user.email, purpose, consumed: false }).sort({ createdAt: -1 });
  if (existing) {
    const elapsed = (Date.now() - existing.lastSentAt.getTime()) / 1000;
    if (elapsed < env.otpResendCooldownSeconds) {
      const wait = Math.ceil(env.otpResendCooldownSeconds - elapsed);
      const err = new Error(`Please wait ${wait}s before requesting a new OTP.`);
      err.status = 429;
      throw err;
    }
  }

  const code = generateOtpCode();
  const codeHash = hashToken(`${user.email}:${purpose}:${code}`);
  const expiresAt = new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000);

  await Otp.updateMany({ email: user.email, purpose, consumed: false }, { consumed: true });
  await Otp.create({
    email: user.email,
    purpose,
    codeHash,
    lastSentAt: new Date(),
    expiresAt,
  });

  try {
    await sendOtpEmail({ to: user.email, name: user.fullName, code, purpose });
  } catch (mailErr) {
    console.error('[MAILER:ERROR] Failed to send OTP email:', mailErr.message);
    const err = new Error(`Unable to send verification email (${mailErr.message}). Please check SMTP configuration.`);
    err.status = 502;
    throw err;
  }
  return {
    expiresInMinutes: env.otpExpiresMinutes,
    ...(env.allowDevOtp ? { devOtp: code } : {}),
  };
}

async function createSession(res, user, device = 'web') {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshHash = hashToken(refreshToken);
  const refreshExpires = new Date(Date.now() + parseDurationMs(env.jwtRefreshExpires));

  // Keep max 10 active device sessions per user
  const freshUser = await User.findById(user._id).select('+refreshTokens');
  const activeTokens = (freshUser.refreshTokens || []).filter((t) => t.expiresAt > new Date()).slice(-9);
  activeTokens.push({ tokenHash: refreshHash, device: String(device || 'web').slice(0, 60), expiresAt: refreshExpires });
  freshUser.refreshTokens = activeTokens;
  freshUser.lastLoginAt = new Date();
  await freshUser.save();

  res.cookie('rentpro_access', accessToken, { ...COOKIE_OPTS, maxAge: parseDurationMs(env.jwtAccessExpires) });
  res.cookie('rentpro_refresh', refreshToken, { ...COOKIE_OPTS, maxAge: parseDurationMs(env.jwtRefreshExpires) });

  return {
    accessToken,
    refreshToken,
    user: freshUser.toSafeJSON(),
  };
}

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const {
      fullName,
      email,
      phone,
      password,
      role = 'renter',
      state = '',
      city = '',
      area = '',
      address = '',
      gender = '',
      dateOfBirth = '',
      occupation = '',
      idType = '',
      bio = '',
      preferredLocations = [],
      coverageStates = [],
      coverageCities = [],
      coverageAreas = [],
    } = req.body;

    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'Full name, email, phone, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    const allowedSignupRoles = ['renter', 'buyer', 'landlord', 'agent'];
    const safeRole = allowedSignupRoles.includes(role) ? role : 'renter';

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const normalizeArr = (v) =>
      Array.isArray(v)
        ? v.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
        : String(v || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: cleanEmail,
      phone: String(phone).trim(),
      passwordHash,
      role: safeRole,
      gender,
      dateOfBirth,
      occupation,
      idType,
      bio,
      location: { country: 'Nigeria', state, city, area, address },
      preferredLocations: normalizeArr(preferredLocations),
      agentCoverage:
        safeRole === 'agent'
          ? {
              states: normalizeArr(coverageStates.length ? coverageStates : state),
              cities: normalizeArr(coverageCities.length ? coverageCities : city),
              areas: normalizeArr(coverageAreas.length ? coverageAreas : area),
              isAvailable: true,
            }
          : undefined,
      emailVerified: false,
      status: 'pending_verification',
    });

    let otpMeta;
    try {
      otpMeta = await issueOtp(user, 'register');
    } catch (otpErr) {
      // Roll back unverified user if OTP email dispatch failed so user can retry cleanly
      await User.deleteOne({ _id: user._id, emailVerified: false }).catch(() => {});
      throw otpErr;
    }
    res.status(201).json({
      success: true,
      message: 'Account created! Enter the 6-digit OTP sent to your email to verify and continue.',
      otpRequired: true,
      purpose: 'register',
      email: user.email,
      ...otpMeta,
    });
  })
);

// POST /api/auth/login (step 1: verify password, portal access & send email OTP)
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password, portal } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_SUSPENDED',
        message: user.suspensionReason
          ? `Account suspended: ${user.suspensionReason}`
          : 'Your account has been suspended. Please contact support.',
      });
    }

    const match = await bcrypt.compare(String(password), user.passwordHash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Enforce dedicated portal access boundaries when portal is specified
    if (portal) {
      if (portal === 'user' && !['renter', 'buyer', 'landlord'].includes(user.role)) {
        return res.status(403).json({
          success: false,
          code: 'WRONG_PORTAL',
          message:
            user.role === 'agent'
              ? 'Verifying agents must sign in through the Agent Portal.'
              : 'Staff and administrators must sign in through their dedicated department portal.',
        });
      }
      if (portal === 'agent' && user.role !== 'agent') {
        return res.status(403).json({
          success: false,
          code: 'WRONG_PORTAL',
          message: 'This portal is strictly for registered Field Verifying Agents.',
        });
      }
      if (portal === 'admin' && user.role !== 'admin' && !(user.role === 'staff' && user.department === 'executive')) {
        return res.status(403).json({
          success: false,
          code: 'WRONG_PORTAL',
          message: 'Access restricted to Super Admin and Executive leadership.',
        });
      }
      if (portal === 'staff' && !['admin', 'staff'].includes(user.role)) {
        return res.status(403).json({
          success: false,
          code: 'WRONG_PORTAL',
          message: 'Access restricted to authorized RENTPRO staff.',
        });
      }
      if (portal.startsWith('dept:')) {
        const targetDept = portal.slice(5);
        const allowed =
          user.role === 'admin' ||
          (user.role === 'staff' && (user.department === 'executive' || user.department === targetDept));
        if (!allowed) {
          return res.status(403).json({
            success: false,
            code: 'WRONG_PORTAL',
            message: `Your account is not assigned to the ${targetDept.replace(/_/g, ' ')} department.`,
          });
        }
      }
    }

    const purpose = user.emailVerified ? 'login' : 'register';
    const otpMeta = await issueOtp(user, purpose);

    res.json({
      success: true,
      message: 'Verification OTP sent to your email.',
      otpRequired: true,
      purpose,
      email: user.email,
      portal: portal || null,
      ...otpMeta,
    });
  })
);

// POST /api/auth/verify-otp (step 2: verify OTP & issue persistent JWT pair)
router.post(
  '/verify-otp',
  asyncHandler(async (req, res) => {
    const { email, code, purpose = 'login', device = 'web' } = req.body;
    if (!email || !code) {
      return res.status(400).json({ success: false, message: 'Email and 6-digit OTP code are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'This account is suspended.' });
    }

    const otp = await Otp.findOne({
      email: cleanEmail,
      purpose,
      consumed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otp) {
      return res.status(400).json({ success: false, message: 'OTP expired or not found. Please request a new code.' });
    }
    if (otp.attempts >= otp.maxAttempts) {
      otp.consumed = true;
      await otp.save();
      return res.status(429).json({ success: false, message: 'Too many invalid attempts. Request a new OTP.' });
    }

    const submittedHash = hashToken(`${cleanEmail}:${purpose}:${String(code).trim()}`);
    if (submittedHash !== otp.codeHash) {
      otp.attempts += 1;
      await otp.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP code. ${otp.maxAttempts - otp.attempts} attempts remaining.`,
      });
    }

    otp.consumed = true;
    await otp.save();

    if (purpose === 'register' || !user.emailVerified) {
      user.emailVerified = true;
      if (user.status === 'pending_verification') user.status = 'active';
      await user.save();
      await notifyUser({
        userId: user._id,
        title: 'Welcome to RENTPRO!',
        message: 'Your email is verified. Discover properties, make smart requests, or list your property anytime.',
        category: 'security',
      });
    }

    const session = await createSession(res, user, device);
    res.json({
      success: true,
      message: purpose === 'register' ? 'Email verified! Welcome to RENTPRO.' : 'Sign-in verified!',
      ...session,
    });
  })
);

// POST /api/auth/resend-otp
router.post(
  '/resend-otp',
  asyncHandler(async (req, res) => {
    const { email, purpose = 'login' } = req.body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with that email.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account is suspended.' });
    }
    const otpMeta = await issueOtp(user, purpose);
    res.json({ success: true, message: 'New OTP code sent to your email.', ...otpMeta });
  })
);

// POST /api/auth/refresh
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.body.refreshToken || (req.cookies && req.cookies.rentpro_refresh);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token required.' });
    }
    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch (_err) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    const user = await User.findById(payload.sub).select('+refreshTokens');
    if (!user || user.status === 'suspended' || (user.tokenVersion || 0) !== (payload.tv || 0)) {
      return res.status(401).json({ success: false, message: 'Session revoked. Please sign in again.' });
    }

    const hash = hashToken(token);
    const idx = (user.refreshTokens || []).findIndex((t) => t.tokenHash === hash && t.expiresAt > new Date());
    if (idx === -1) {
      return res.status(401).json({ success: false, message: 'Refresh token not recognized.' });
    }

    // Rotate refresh token
    user.refreshTokens.splice(idx, 1);
    const newAccess = signAccessToken(user);
    const newRefresh = signRefreshToken(user);
    user.refreshTokens.push({
      tokenHash: hashToken(newRefresh),
      device: req.body.device || 'web',
      expiresAt: new Date(Date.now() + parseDurationMs(env.jwtRefreshExpires)),
    });
    await user.save();

    res.cookie('rentpro_access', newAccess, { ...COOKIE_OPTS, maxAge: parseDurationMs(env.jwtAccessExpires) });
    res.cookie('rentpro_refresh', newRefresh, { ...COOKIE_OPTS, maxAge: parseDurationMs(env.jwtRefreshExpires) });

    res.json({
      success: true,
      accessToken: newAccess,
      refreshToken: newRefresh,
      user: user.toSafeJSON(),
    });
  })
);

// POST /api/auth/logout
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = req.body.refreshToken || (req.cookies && req.cookies.rentpro_refresh);
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        const hash = hashToken(token);
        await User.updateOne({ _id: payload.sub }, { $pull: { refreshTokens: { tokenHash: hash } } });
      } catch (_err) {
        // ignore
      }
    }
    res.clearCookie('rentpro_access', { path: '/' });
    res.clearCookie('rentpro_refresh', { path: '/' });
    res.json({ success: true, message: 'Signed out successfully.' });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ success: true, user: req.user.toSafeJSON() });
  })
);

// PATCH /api/auth/me
router.patch(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const allowed = ['fullName', 'phone', 'bio', 'occupation', 'gender', 'dateOfBirth', 'marketingOptIn'];
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) req.user[f] = req.body[f];
    });
    if (req.body.location) {
      req.user.location = { ...req.user.location.toObject?.() || req.user.location, ...req.body.location };
    }
    if (req.body.agentCoverage && req.user.role === 'agent') {
      const norm = (v) =>
        Array.isArray(v)
          ? v.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
          : String(v || '')
              .split(',')
              .map((s) => s.trim().toLowerCase())
              .filter(Boolean);
      if (req.body.agentCoverage.states !== undefined) req.user.agentCoverage.states = norm(req.body.agentCoverage.states);
      if (req.body.agentCoverage.cities !== undefined) req.user.agentCoverage.cities = norm(req.body.agentCoverage.cities);
      if (req.body.agentCoverage.areas !== undefined) req.user.agentCoverage.areas = norm(req.body.agentCoverage.areas);
      if (req.body.agentCoverage.isAvailable !== undefined) {
        req.user.agentCoverage.isAvailable = Boolean(req.body.agentCoverage.isAvailable);
      }
    }
    await req.user.save();
    res.json({ success: true, user: req.user.toSafeJSON(), message: 'Profile updated.' });
  })
);

module.exports = router;
