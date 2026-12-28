const { verifyAccessToken } = require('../utils/tokens');
const { User } = require('../models/User');

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  if (req.cookies && req.cookies.rentpro_access) return req.cookies.rentpro_access;
  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_SUSPENDED',
        message: user.suspensionReason
          ? `Account suspended: ${user.suspensionReason}`
          : 'Your account has been suspended. Contact Trust & Safety.',
      });
    }
    if ((user.tokenVersion || 0) !== (payload.tv || 0)) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, code: 'TOKEN_EXPIRED', message: 'Access token expired' });
    }
    return res.status(401).json({ success: false, message: 'Invalid authentication token' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearer(req);
    if (!token) return next();
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (user && user.status !== 'suspended' && (user.tokenVersion || 0) === (payload.tv || 0)) {
      req.user = user;
    }
  } catch (_err) {
    // ignore invalid optional token
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (req.user.role === 'admin') return next(); // Super admin bypass
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission for this action' });
    }
    next();
  };
}

function requireDepartment(...departments) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (req.user.role === 'admin') return next();
    if (req.user.role === 'staff' && (req.user.department === 'executive' || departments.includes(req.user.department))) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Requires department access: ${departments.join(', ')}`,
    });
  };
}

module.exports = { authenticate, optionalAuth, requireRole, requireDepartment };
