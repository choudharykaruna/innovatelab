const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  code:      { type: String, required: true, unique: true },
  issuedTo:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  dueDate:   { type: Date, default: null },
  status:    { type: String, enum: ['available', 'issued', 'overdue', 'maintenance'], default: 'available' },
  condition: { type: String, enum: ['Excellent', 'Good', 'Fair', 'Poor'], default: 'Good' },
}, { timestamps: true });

module.exports = mongoose.model('Device', deviceSchema);
