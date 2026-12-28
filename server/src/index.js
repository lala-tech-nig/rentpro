const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { uploadsRoot } = require('./config/cloudinary');

const authRoutes = require('./routes/auth.routes');
const propertyRoutes = require('./routes/property.routes');
const verificationRoutes = require('./routes/verification.routes');
const walletRoutes = require('./routes/wallet.routes');
const bookingRoutes = require('./routes/booking.routes');
const chatRoutes = require('./routes/chat.routes');
const requestRoutes = require('./routes/request.routes');
const managementRoutes = require('./routes/management.routes');
const marketingRoutes = require('./routes/marketing.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

// Trust proxy behind Nginx / Cloudflare / ALB for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security & performance middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(compression());
app.use(cookieParser());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin) || !env.isProd) {
        return callback(null, true);
      }
      return callback(new Error('CORS blocked for this origin'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
if (!env.isProd) app.use(morgan('dev'));

// Tiered rate limiting (1M+ user readiness)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please slow down.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { success: false, message: 'Too many authentication attempts. Try again shortly.' },
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/resend-otp', authLimiter);

// Uploaded media fallback directory
app.use('/uploads', express.static(uploadsRoot, { maxAge: '7d' }));

// Health & readiness probes for Kubernetes / load balancers
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'RENTPRO API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/verifications', verificationRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/management', managementRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/admin', adminRoutes);

// Serve web client static files directly for seamless single-port deployment
const clientDir = path.resolve(__dirname, '../../client');
app.use(express.static(clientDir, { maxAge: env.isProd ? '1h' : 0 }));
app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

// Global error handler
app.use((err, _req, res, _next) => {
  const status = err.status || (err.name === 'ValidationError' ? 400 : err.name === 'CastError' ? 400 : 500);
  if (status >= 500) {
    console.error('[ERROR]', err);
  }
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(env.isProd ? {} : { stack: err.stack }),
  });
});

async function start() {
  await connectDB();
  const server = app.listen(env.port, () => {
    console.log(`[RENTPRO] API & Web Server running at http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[RENTPRO] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[BOOT] Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;
