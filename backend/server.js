require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express   = require('express');
const cors      = require('cors');
const path      = require('path');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt    = require('bcryptjs');
const prisma    = require('./prisma');

const app  = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;

// ── Security Headers ────────────────────────────────
app.use(helmet({
  contentSecurityPolicy:     false,
  crossOriginEmbedderPolicy: false,
}));

// ── CORS ────────────────────────────────────────────
const allowedOrigins = [
  'https://learn.kulfiwala.in',
  'https://innovatelab-theta.vercel.app',
  'https://innovatelab-backend.onrender.com',
  'http://localhost:4000',
  'http://localhost:3000',
  'http://127.0.0.1:5500',
];

app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, true); // allow all for now
  },
  methods:             ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders:      ['Content-Type', 'Authorization'],
  credentials:         true,
  optionsSuccessStatus: 200,
}));

// ── Manual CORS headers (extra safety) ──────────────
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin',  '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  next();
});

// ── Body Parser ─────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Global Rate Limit ───────────────────────────────
const globalLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             100,
  message:         { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
  skip:            (req) => req.path === '/api/health',
});
app.use(globalLimiter);

// ── Auth Rate Limit (stricter) ──────────────────────
const authLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             10,
  message:         { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders:   false,
});
app.use('/api/auth/login',    authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/reset/forgot',  authLimiter);

// ── API Routes ───────────────────────────────────────
app.use('/api/auth',        require('./routes/auth'));
app.use('/api/courses',     require('./routes/courses'));
app.use('/api/devices',     require('./routes/devices'));
app.use('/api/admin',       require('./routes/admin'));
app.use('/api/payment',     require('./routes/payment'));
app.use('/api/certificate', require('./routes/certificate'));
app.use('/api/liveclasses', require('./routes/liveclasses'));
app.use('/api/discussions', require('./routes/discussion'));
app.use('/api/reviews',     require('./routes/review'));
app.use('/api/reset',       require('./routes/resetpassword'));

// ── Health Check ─────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status:   'ok',
    message:  'InnovateLab API running!',
    database: 'PostgreSQL',
    time:     new Date().toISOString(),
  });
});

// ── 404 Handler for API ──────────────────────────────
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// ── Serve frontend static files ──────────────────────
app.use(express.static(path.join(__dirname, '../frontend'), {
  etag:         false,
  lastModified: false,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma',        'no-cache');
      res.setHeader('Expires',       '0');
    }
  }
}));

// ── SPA fallback ──────────────────────────────────────
app.get('*', (req, res, next) => {
  if (req.path.includes('.')) return next();
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma',        'no-cache');
  res.setHeader('Expires',       '0');
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Global Error Handler ─────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

// ── Create default admin ──────────────────────────────
async function createDefaultAdmin() {
  try {
    const existing = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });
    if (!existing) {
      const hashed = await bcrypt.hash('Admin@1234!', 10);
      await prisma.user.create({
        data: {
          name:        'Admin',
          email:       'admin@innovatelab.in',
          password:    hashed,
          role:        'ADMIN',
          avatar:      'AD',
          avatarColor: '#2196f3',
          isVerified:  true,
        }
      });
      console.log('👤  Default admin created');
      console.log('    Email:    admin@innovatelab.in');
      console.log('    Password: Admin@1234!');
    }
  } catch (err) {
    console.error('Admin creation error:', err.message);
  }
}

// ── Start server ──────────────────────────────────────
async function startServer() {
  try {
    await prisma.$connect();
    console.log('✅  PostgreSQL connected via Prisma!');
    await createDefaultAdmin();

    app.listen(PORT, () => {
      console.log(`🚀  InnovateLab running at http://localhost:${PORT}`);
      console.log(`📦  Database: PostgreSQL (Supabase)`);
    });
  } catch (err) {
    console.error('❌  Failed to start server:', err.message);
    process.exit(1);
  }
}

// ── Graceful shutdown ─────────────────────────────────
process.on('beforeExit', async () => {
  await prisma.$disconnect();
  console.log('🔌  Database disconnected');
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

startServer();