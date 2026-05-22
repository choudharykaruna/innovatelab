const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
  studentId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId:         { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  progress:         { type: Number, default: 0 },
  status:           { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
  lessonsCompleted: { type: Number, default: 0 },
  totalLessons:     { type: Number, default: 10 },
  deviceIssued:     { type: String, default: null },
  paidAmount:       { type: Number, default: 0 },
  paymentId:        { type: String, default: null },
  startDate:        { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);