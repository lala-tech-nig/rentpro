const { Notification } = require('../models/Operations');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function slugify(text) {
  return `${String(text || 'property')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)}-${Date.now().toString(36)}`;
}

/**
 * Redacts phone numbers and email addresses in anonymized property chats so
 * seller/buyer identities remain protected inside the platform until inspection/approval.
 */
function maskContactInfo(text = '') {
  let masked = String(text || '');
  let applied = false;

  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  if (emailRegex.test(masked)) {
    applied = true;
    masked = masked.replace(emailRegex, '[email hidden for safety]');
  }

  // Matches sequences of 8–14 phone digits with optional +, spaces, hyphens
  const phoneRegex = /(\+?\d[\d\s\-().]{7,15}\d)/g;
  if (phoneRegex.test(masked)) {
    applied = true;
    masked = masked.replace(phoneRegex, '[phone hidden for safety]');
  }

  return { text: masked, applied };
}

async function notifyUser({ userId, title, message, category = 'system', link = '', metadata = {} }) {
  try {
    if (!userId) return null;
    return await Notification.create({
      user: userId,
      title,
      message,
      category,
      link,
      metadata,
    });
  } catch (err) {
    console.warn('[NOTIFY] Failed:', err.message);
    return null;
  }
}

async function notifyAdmins({ User, title, message, category = 'system', link = '', metadata = {} }) {
  try {
    const admins = await User.find({
      role: { $in: ['admin', 'staff'] },
      status: 'active',
    })
      .select('_id')
      .lean();
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((a) => ({
        user: a._id,
        title,
        message,
        category,
        link,
        metadata,
      }))
    );
  } catch (err) {
    console.warn('[NOTIFY_ADMINS] Failed:', err.message);
  }
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  asyncHandler,
  slugify,
  maskContactInfo,
  notifyUser,
  notifyAdmins,
  escapeRegex,
};
