const mongoose = require('mongoose');

const liveClassSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  trainerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
  date:        { type: Date, required: true },
  duration:    { type: String, default: '60 min' },
  joinLink:    { type: String, required: true },
  status:      { type: String, enum: ['upcoming', 'live', 'completed', 'cancelled'], default: 'upcoming' },
  attendees:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

module.exports = mongoose.model('LiveClass', liveClassSchema);