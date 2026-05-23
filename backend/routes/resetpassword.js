const express = require('express');
const crypto  = require('crypto');
const User    = require('../models/User');

const router = express.Router();
const resetTokens = {};

// ── Send email via Brevo API ─────────────────────────
async function sendEmail(to, name, resetLink) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender:    { name: 'InnovateLab', email: process.env.BREVO_SENDER_EMAIL },
      to:        [{ email: to, name: name }],
      subject:   'Reset your InnovateLab password',
      htmlContent: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f8f9ff;border-radius:16px;">
          <div style="text-align:center;margin-bottom:24px;">
            <h1 style="font-size:24px;color:#0a0a0f;margin:0;">🔒 Reset Password</h1>
          </div>
          <div style="background:white;border-radius:12px;padding:28px;">
            <p style="color:#374151;font-size:15px;margin-bottom:16px;">Hi <strong>${name}</strong>,</p>
            <p style="color:#374151;font-size:15px;margin-bottom:24px;">
              We received a request to reset your InnovateLab password. Click the button below to set a new password.
            </p>
            <div style="text-align:center;margin-bottom:24px;">
              <a href="${resetLink}"
                style="background:#5b4cf5;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;display:inline-block;">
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
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Email send failed');
  return data;
}

// ── POST /api/reset/forgot ───────────────────────────
router.post('/forgot', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'No account found with this email' });

    const token     = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 60 * 60 * 1000;
    resetTokens[token] = { userId: user._id, expiresAt };

    const resetLink = `https://learn.kulfiwala.in/reset-password.html?token=${token}`;

    await sendEmail(email, user.name, resetLink);

    res.json({ message: 'Reset link sent to your email!' });

  } catch (err) {
    console.error('Reset email error:', err);
    res.status(500).json({ error: 'Failed to send email: ' + err.message });
  }
});

// ── GET /api/reset/verify/:token ─────────────────────
router.get('/verify/:token', (req, res) => {
  const data = resetTokens[req.params.token];
  if (!data) return res.status(400).json({ error: 'Invalid or expired reset link' });
  if (Date.now() > data.expiresAt) {
    delete resetTokens[req.params.token];
    return res.status(400).json({ error: 'Reset link has expired' });
  }
  res.json({ valid: true });
});

// ── POST /api/reset/reset ────────────────────────────
router.post('/reset', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ error: 'Token and password are required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const data = resetTokens[token];
    if (!data) return res.status(400).json({ error: 'Invalid or expired reset link' });
    if (Date.now() > data.expiresAt) {
      delete resetTokens[token];
      return res.status(400).json({ error: 'Reset link has expired' });
    }

    const user = await User.findById(data.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.password = password;
    await user.save();
    delete resetTokens[token];

    res.json({ message: 'Password reset successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;