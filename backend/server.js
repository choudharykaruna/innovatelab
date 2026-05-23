require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;

// ── Middleware ──────────────────────────────────────
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:4000',
    'https://learn.kulfiwala.in',
    'https://innovatelab.vercel.app',
    'https://www.learn.kulfiwala.in',
  ],
  credentials: true,
}));
app.use(express.json());

// Serve frontend files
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
      password:    'admin123',
      role:        'admin',
      avatar:      'AD',
      avatarColor: '#5b4cf5',
    });
    console.log('👤  Default admin created');
    console.log('    Email:    admin@innovatelab.in');
    console.log('    Password: admin123');
    console.log('    ⚠️  Change this password after first login!');
  }
}

// ── Routes ──────────────────────────────────────────
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/devices', require('./routes/devices'));
app.use('/api/admin',   require('./routes/admin'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/certificate', require('./routes/certificate'));
app.use('/api/liveclasses', require('./routes/liveclasses'));
app.use('/api/discussions', require('./routes/discussion'));
app.use('/api/reviews',     require('./routes/review'));
app.use('/api/reset', require('./routes/resetpassword'));

// ── Health Check ────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'InnovateLab API running!' });
});

// ── Serve Frontend ───────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀  InnovateLab running at http://localhost:${PORT}`);
});