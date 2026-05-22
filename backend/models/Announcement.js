const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  body:  { type: String, required: true },
  type:  { type: String, enum: ['course', 'admin', 'event', 'general'], default: 'general' },
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);