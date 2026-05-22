const mongoose = require('mongoose');

const discussionSchema = new mongoose.Schema({
  courseId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message:   { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Discussion', discussionSchema);