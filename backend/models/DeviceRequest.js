const mongoose = require('mongoose');

const deviceRequestSchema = new mongoose.Schema({
  studentId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
  deviceId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Device', default: null },
  deviceType: { type: String, required: true },
  reason:     { type: String, default: '' },
  status:     { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('DeviceRequest', deviceRequestSchema);