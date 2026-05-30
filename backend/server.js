require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const path       = require('path');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');

const app  = express();
const PORT = process.env.PORT || 4000;

// ── Security Headers ────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // disabled to not break frontend
  crossOriginEmbedderPolicy: false,
}));

// ── CORS ────────────────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.options('*', cors());

// ── Body Parser ─────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Global Rate Limit ───────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/api/health', // skip health check
});
app.use(globalLimiter);

// ── Auth Rate Limit (stricter) ──────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // 10 attempts per 15 min
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login',    authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/reset/forgot',  authLimiter);

// ── Serve frontend files ────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// ── Connect to MongoDB ──────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅  MongoDB Atlas connected!');
    createDefaultAdmin();
  })
  .catch((err) => {
    console.error('❌  MongoDB connection failed:', err.message);
    process.exit(1);
  });

// ── Create default admin if none exists ─────────────
async function createDefaultAdmin() {
  const User = require('./models/User');
  const adminExists = await User.findOne({ role: 'admin' });
  if (!adminExists) {
    await User.create({
      name:        'Admin',
      email:       'admin@innovatelab.in',
      password:    'Admin@1234!',
      role:        'admin',
      avatar:      'AD',
      avatarColor: '#2196f3',
      isVerified:  true,
    });
    console.log('👤  Default admin created');
    console.log('    Email:    admin@innovatelab.in');
    console.log('    Password: Admin@1234!');
    console.log('    ⚠️  Change this password after first login!');
  }
}

// ── Routes ──────────────────────────────────────────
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
    status:  'ok',
    message: 'InnovateLab API running!',
    time:    new Date().toISOString(),
  });
});

// ── 404 Handler ──────────────────────────────────────
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// ── Serve Frontend ───────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Global Error Handler ─────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`🚀  InnovateLab running at http://localhost:${PORT}`);
});