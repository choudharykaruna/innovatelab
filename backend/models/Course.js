const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  vimeoUrl:    { type: String, default: '' },
  duration:    { type: String, default: '10 min' },
  description: { type: String, default: '' },
});

const faqSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer:   { type: String, required: true },
});

const moduleSchema = new mongoose.Schema({
  title:   { type: String, required: true },
  lessons: [lessonSchema],
});

const courseSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  tag:         { type: String, default: '' },
  emoji:       { type: String, default: '📚' },
  thumb:       { type: String, default: 'purple' },
  duration:    { type: String, default: '8 weeks' },
  modules:     { type: Number, default: 10 },
  level:       { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  trainerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  enrolled:    { type: Number, default: 0 },
  description: { type: String, default: '' },
  syllabus:    [{ type: String }],
  lessons:     [lessonSchema],
  courseModules: [moduleSchema],
  faqs:        [faqSchema],
  price:       { type: Number, default: 999 },
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);