const express  = require('express');
const crypto   = require('crypto');
const bcrypt   = require('bcryptjs');
const prisma   = require('../prisma');
const { Resend } = require('resend');

const router = express.Router();
const resend = new Resend(process.env.RESEND_API_KEY);

// ── POST /api/reset/forgot ────────────────────────────
router.post('/forgot', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (!user)
      return res.status(404).json({ error: 'No account found with this email' });

    // Delete old tokens for this email
    await prisma.passwordReset.deleteMany({
      where: { email: email.toLowerCase() }
    });

    // Create new token in DB
    const token     = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordReset.create({
      data: {
        email:     email.toLowerCase(),
        token,
        expiresAt,
      }
    });

    const resetLink = `https://learn.kulfiwala.in/reset-password.html?token=${token}`;

    await resend.emails.send({
      from:    'InnovateLab <onboarding@resend.dev>',
      to:      email,
      subject: 'Reset your InnovateLab password',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f0f8ff;border-radius:16px;">
          <div style="text-align:center;margin-bottom:24px;">
            <h1 style="font-size:24px;color:#0a0a0f;margin:0;">🔒 Reset Password</h1>
          </div>
          <div style="background:white;border-radius:12px;padding:28px;">
            <p style="color:#374151;font-size:15px;margin-bottom:16px;">Hi <strong>${user.name}</strong>,</p>
            <p style="color:#374151;font-size:15px;margin-bottom:24px;">
              We received a request to reset your InnovateLab password.
              Click the button below to set a new password.
            </p>
            <div style="text-align:center;margin-bottom:24px;">
              <a href="${resetLink}"
                style="background:#2196f3;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;display:inline-block;">
                Reset Password →
              </a>
            </div>
            <p style="color:#9ca3af;font-size:13px;margin-bottom:8px;">
              This link expires in <strong>1 hour</strong>.
            </p>
            <p style="color:#9ca3af;font-size:13px;">
              If you didn't request this, you can safely ignore this email.
            </p>
          </div>
          <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:20px;">
            © 2024 InnovateLab · learn.kulfiwala.in
          </p>
        </div>
      `,
    });

    res.json({ message: 'Reset link sent to your email!' });

  } catch (err) {
    console.error('Reset email error:', err);
    res.status(500).json({ error: 'Failed to send email: ' + err.message });
  }
});

// ── GET /api/reset/verify/:token ──────────────────────
router.get('/verify/:token', async (req, res) => {
  try {
    const record = await prisma.passwordReset.findUnique({
      where: { token: req.params.token }
    });

    if (!record)
      return res.status(400).json({ error: 'Invalid or expired reset link' });

    if (new Date() > record.expiresAt) {
      await prisma.passwordReset.delete({ where: { token: req.params.token } });
      return res.status(400).json({ error: 'Reset link has expired' });
    }

    res.json({ valid: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/reset/reset ─────────────────────────────
router.post('/reset', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ error: 'Token and password are required' });
    if (password.length < 8)
      return res.status(400).json({ error: 'Password must be at least 8 characters' });

    // Find token in DB
    const record = await prisma.passwordReset.findUnique({
      where: { token }
    });
    if (!record)
      return res.status(400).json({ error: 'Invalid or expired reset link' });

    if (new Date() > record.expiresAt) {
      await prisma.passwordReset.delete({ where: { token } });
      return res.status(400).json({ error: 'Reset link has expired' });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: record.email }
    });
    if (!user)
      return res.status(404).json({ error: 'User not found' });

    // Hash new password
    const hashed = await bcrypt.hash(password, 10);

    // Update password
    await prisma.user.update({
      where: { email: record.email },
      data:  { password: hashed }
    });

    // Delete used token
    await prisma.passwordReset.delete({ where: { token } });

    res.json({ message: 'Password reset successfully!' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;