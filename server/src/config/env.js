const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const parseList = (value, fallback) => {
  if (!value) return fallback;
  return value.split(',').map((s) => s.trim()).filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: parseList(process.env.CORS_ORIGINS, [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://localhost:5000',
    'http://localhost:8081',
  ]),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentpro',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'rentpro_dev_access_secret_replace_in_prod_928374',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'rentpro_dev_refresh_secret_replace_in_prod_192837',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '30d',
  otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES || 10),
  otpResendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 45),
  allowDevOtp: (process.env.ALLOW_DEV_OTP || 'true') === 'true' && process.env.NODE_ENV !== 'production',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'rentpro',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'RENTPRO <noreply@rentpro.app>',
  },
  defaultCurrency: process.env.DEFAULT_CURRENCY || 'NGN',
  defaultVerificationFee: Number(process.env.DEFAULT_VERIFICATION_FEE || 25000),
};

if (env.isProd) {
  const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'MONGODB_URI'];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`[BOOT] Missing required production env vars: ${missing.join(', ')}`);
    process.exit(1);
  }
}

module.exports = env;
