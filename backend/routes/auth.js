require('dotenv').config();
const express  = require('express');
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcryptjs');
const Joi      = require('joi');
const crypto   = require('crypto');
const prisma   = require('../prisma');
const { Resend } = require('resend');

const router = express.Router();
const resend = new Resend(process.env.RESEND_API_KEY);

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
                      'string.min':          'Password must be at least 8 characters',
                      'string.pattern.name': 'Password must contain uppercase, number and special character',
                    }),
  role: Joi.string().valid('student', 'trainer', 'STUDENT', 'TRAINER').default('student'),
  grade:          Joi.number().min(6).max(12).allow(null, ''),
  school:         Joi.string().max(100).allow(''),
  specialization: Joi.string().max(100).allow(''),
  rating:         Joi.number().min(1).max(5).allow(null, ''),  
  bio:            Joi.string().max(500).allow(''),              
  experience:     Joi.string().max(100).allow(''), 
});

const loginSchema = Joi.object({
  email:    Joi.string().email().required(),
  password: Joi.string().required(),
});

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
    // 1. Validate
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) {
      const messages = error.details.map(d => d.message).join(', ');
      return res.status(400).json({ error: messages });
    }

    const { name, email, password, role, grade, school, specialization } = value;

    // 2. Check existing
    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (existing)
      return res.status(409).json({ error: 'Email already registered' });

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Avatar
    const colors      = ['#2196f3', '#00acc1', '#f59e0b', '#f43f5e'];
    const avatar      = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    // 5. Create user
    const user = await prisma.user.create({
      data: {
        name,
        email:          email.toLowerCase(),
        password:       hashedPassword,
        role:           role.toUpperCase(),
        grade:          grade ? parseInt(grade) : null,
        school:         school         || '',
        specialization: specialization || '',
        avatar,
        avatarColor,
        isVerified: false,
      }
    });

    // 6. Create verification token in DB
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const expiresAt   = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.passwordReset.create({
      data: {
        email:     email.toLowerCase(),
        token:     verifyToken,
        expiresAt,
      }
    });

    // 7. Send verification email
    try {
      await sendVerificationEmail(email, name, verifyToken);
    } catch (emailErr) {
      console.error('Verification email failed:', emailErr.message);
    }

    // 8. Return JWT token
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    const { password: _, ...safeUser } = user;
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
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (!user)
      return res.status(401).json({ error: 'Invalid email or password' });

    // 3. Check password
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password' });

    // 4. Issue token
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    const { password: _, ...safeUser } = user;
    res.json({
      token,
      user: safeUser,
      verified: user.isVerified,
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

    const record = await prisma.passwordReset.findUnique({
      where: { token }
    });

    if (!record)
      return res.status(400).json({ error: 'Invalid or expired verification link' });

    if (new Date() > record.expiresAt) {
      await prisma.passwordReset.delete({ where: { token } });
      return res.status(400).json({ error: 'Verification link has expired' });
    }

    // Mark user verified
    await prisma.user.update({
      where: { email: record.email },
      data:  { isVerified: true }
    });

    // Delete used token
    await prisma.passwordReset.delete({ where: { token } });

    res.json({ message: 'Email verified successfully! You can now login.' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RESEND VERIFICATION ───────────────────────────
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user)
      return res.status(404).json({ error: 'No account found' });
    if (user.isVerified)
      return res.status(400).json({ error: 'Email already verified' });

    const verifyToken = crypto.randomBytes(32).toString('hex');
    const expiresAt   = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.passwordReset.create({
      data: { email: email.toLowerCase(), token: verifyToken, expiresAt }
    });

    await sendVerificationEmail(email, user.name, verifyToken);
    res.json({ message: 'Verification email sent!' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET CURRENT USER ──────────────────────────────
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader)
      return res.status(401).json({ error: 'No token provided' });

    const token   = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true, name: true, email: true,
        role: true, grade: true, school: true,
        avatar: true, avatarColor: true,
        isVerified: true, createdAt: true,
      }
    });

    if (!user)
      return res.status(404).json({ error: 'User not found' });

    res.json({ user });

  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;