require('dotenv').config();
const express = require('express');
const jwt     = require('jsonwebtoken');
const Joi     = require('joi');
const User    = require('../models/User');
const { Resend } = require('resend');

const router  = express.Router();
const resend  = new Resend(process.env.RESEND_API_KEY);

// ── Validation schemas ────────────────────────────
const registerSchema = Joi.object({
  name:           Joi.string().min(2).max(50).required(),
  email:          Joi.string().email().required(),
  password:       Joi.string()
                    .min(8)
                    .pattern(/[A-Z]/, 'uppercase')
                    .pattern(/[0-9]/, 'number')
                    .pattern(/[^A-Za-z0-9]/, 'special char')
                    .required()
                    .messages({
                      'string.min':     'Password must be at least 8 characters',
                      'string.pattern.name': 'Password must contain uppercase, number and special character',
                    }),
  role:           Joi.string().valid('student', 'trainer').default('student'),
  grade:          Joi.number().min(6).max(12).allow(null, ''),
  school:         Joi.string().max(100).allow(''),
  specialization: Joi.string().max(100).allow(''),
});

const loginSchema = Joi.object({
  email:    Joi.string().email().required(),
  password: Joi.string().required(),
});

// ── Email verification token store (memory) ───────
// In production use Redis or MongoDB
const verificationTokens = {};

// ── Send verification email ───────────────────────
async function sendVerificationEmail(email, name, token) {
  const verifyLink = `${process.env.FRONTEND_URL || 'https://learn.kulfiwala.in'}/verify-email.html?token=${token}`;
  await resend.emails.send({
    from:    'InnovateLab <onboarding@resend.dev>',
    to:      email,
    subject: 'Verify your InnovateLab email',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f0f8ff;border-radius:16px;">
        <h1 style="color:#2196f3;font-size:24px;">Welcome to InnovateLab! 🎉</h1>
        <div style="background:white;border-radius:12px;padding:28px;">
          <p style="color:#374151;">Hi <strong>${name}</strong>,</p>
          <p style="color:#374151;">Please verify your email to activate your account.</p>
          <div style="text-align:center;margin:24px 0;">
            <a href="${verifyLink}" style="background:#2196f3;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;display:inline-block;">
              Verify Email →
            </a>
          </div>
          <p style="color:#9ca3af;font-size:13px;">This link expires in 24 hours.</p>
        </div>
        <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:20px;">© 2024 InnovateLab · learn.kulfiwala.in</p>
      </div>
    `,
  });
}

// ── REGISTER ──────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    // 1. Validate input
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) {
      const messages = error.details.map(d => d.message).join(', ');
      return res.status(400).json({ error: messages });
    }

    const { name, email, password, role, grade, school, specialization } = value;

    // 2. Check existing
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing)
      return res.status(409).json({ error: 'Email already registered' });

    // 3. Create avatar
    const colors = ['#2196f3', '#00acc1', '#f59e0b', '#f43f5e'];
    const avatar      = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    // 4. Create user (unverified)
    const user = await User.create({
      name,
      email:          email.toLowerCase(),
      password,
      role:           ['student','trainer'].includes(role) ? role : 'student',
      grade:          grade || null,
      school:         school || '',
      specialization: specialization || '',
      avatar,
      avatarColor,
      isVerified:     false,
    });

    // 5. Send verification email
    const crypto = require('crypto');
    const verifyToken = crypto.randomBytes(32).toString('hex');
    verificationTokens[verifyToken] = {
      userId:    user._id,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };

    try {
      await sendVerificationEmail(email, name, verifyToken);
    } catch (emailErr) {
      console.error('Verification email failed:', emailErr.message);
      // Don't block registration if email fails
    }

    // 6. Return token (allow login but show verification notice)
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...safeUser } = user.toObject();
    res.status(201).json({
      token,
      user: safeUser,
      message: 'Account created! Please check your email to verify your account.',
      requiresVerification: true,
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// ── LOGIN ─────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    // 1. Validate
    const { error, value } = loginSchema.validate(req.body);
    if (error)
      return res.status(400).json({ error: error.details[0].message });

    const { email, password } = value;

    // 2. Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)
      return res.status(401).json({ error: 'Invalid email or password' });

    // 3. Check password
    const match = await user.comparePassword(password);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password' });

    // 4. Issue token
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...safeUser } = user.toObject();
    res.json({
      token,
      user: safeUser,
      verified: user.isVerified || false,
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// ── VERIFY EMAIL ──────────────────────────────────
router.get('/verify-email/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const data = verificationTokens[token];

    if (!data)
      return res.status(400).json({ error: 'Invalid or expired verification link' });

    if (Date.now() > data.expiresAt) {
      delete verificationTokens[token];
      return res.status(400).json({ error: 'Verification link has expired' });
    }

    await User.findByIdAndUpdate(data.userId, { isVerified: true });
    delete verificationTokens[token];

    res.json({ message: 'Email verified successfully! You can now login.' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RESEND VERIFICATION ───────────────────────────
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user)
      return res.status(404).json({ error: 'No account found' });
    if (user.isVerified)
      return res.status(400).json({ error: 'Email already verified' });

    const crypto = require('crypto');
    const verifyToken = crypto.randomBytes(32).toString('hex');
    verificationTokens[verifyToken] = {
      userId:    user._id,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };

    await sendVerificationEmail(email, user.name, verifyToken);
    res.json({ message: 'Verification email sent!' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;