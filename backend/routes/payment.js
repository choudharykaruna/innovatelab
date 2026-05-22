const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

const router = express.Router();

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ── CREATE ORDER ─────────────────────────────────────
// Student clicks Enroll → backend creates a Razorpay order
router.post('/create-order', auth, async (req, res) => {
  try {
    const { courseId } = req.body;

    if (!courseId) return res.status(400).json({ error: 'courseId is required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Check if already enrolled
    const existing = await Enrollment.findOne({
      studentId: req.user.id,
      courseId:  courseId,
    });
    if (existing) return res.status(409).json({ error: 'Already enrolled in this course' });

    const amount = (course.price || 999) * 100;

    console.log('Creating Razorpay order:', { amount, courseId, userId: req.user.id });

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt:  `rcpt_${Date.now()}`,
      notes: {
        courseId: courseId.toString(),
        userId:   req.user.id.toString(),
      },
    });

    console.log('Order created:', order.id);

    res.json({
      orderId:    order.id,
      amount:     order.amount,
      currency:   order.currency,
      courseName: course.title,
      keyId:      process.env.RAZORPAY_KEY_ID,
    });

  } catch (err) {
    console.error('Payment error:', err);
    res.status(500).json({ error: err.message || 'Payment failed' });
  }
});
// ── VERIFY PAYMENT ───────────────────────────────────
// After payment Razorpay sends back signature — we verify it
router.post('/verify', auth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, courseId } = req.body;

    // Verify signature
    const body      = razorpay_order_id + '|' + razorpay_payment_id;
    const expected  = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature) {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    // Payment verified — now enroll the student
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const enrollment = await Enrollment.create({
      studentId:    req.user.id,
      courseId:     course._id,
      totalLessons: course.modules,
      status:       'active',
      paidAmount:   course.price || 999,
      paymentId:    razorpay_payment_id,
    });

    course.enrolled += 1;
    await course.save();

    res.json({ success: true, enrollment });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;