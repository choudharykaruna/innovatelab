const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic
  name:           { type: String, required: true, trim: true },
  email: {
  type:     String,
  required: [true, 'Email is required'],
  unique:   true,
  trim:     true,
  lowercase: true,
  match: [
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    'Please enter a valid email address'
  ],
},
  password:       { type: String, required: true, minlength: 6 },
  role:           { type: String, enum: ['student', 'trainer', 'admin'], default: 'student' },

  // Student fields
  grade:          { type: Number, min: 6, max: 12 },
  school:         { type: String, default: '' },

  // Trainer fields
  specialization: { type: String, default: '' },
  rating:         { type: Number, default: 5.0 },
  students:       { type: Number, default: 0 },
  bio:            { type: String, default: '' },
  experience:     { type: String, default: '' },
  phone:          { type: String, default: '' },
  gender:         { type: String, default: '' },
  dateOfBirth:    { type: String, default: '' },
  bloodGroup:     { type: String, default: '' },
  address:        { type: String, default: '' },
  permanentAddress:{ type: String, default: '' },
  panNumber:      { type: String, default: '' },
  qualification:  { type: String, default: '' },
  dateOfJoining:  { type: String, default: '' },
  fatherName:     { type: String, default: '' },
  motherName:     { type: String, default: '' },
  maritalStatus:  { type: String, default: '' },
  languages:      { type: String, default: '' },
  status:         { type: String, default: 'Active' },
  notes:          { type: String, default: '' },

  // Payroll
  epfNo:          { type: String, default: '' },
  basicSalary:    { type: String, default: '' },
  contractType:   { type: String, default: 'Permanent' },
  workShift:      { type: String, default: 'Morning' },
  workLocation:   { type: String, default: '' },

  // Bank
  accountName:    { type: String, default: '' },
  accountNumber:  { type: String, default: '' },
  bankName:       { type: String, default: '' },
  ifscCode:       { type: String, default: '' },
  branchName:     { type: String, default: '' },

  // Avatar
  avatar:         { type: String, default: '' },
  avatarColor:    { type: String, default: '#2196f3' },
  photo:          { type: String, default: '' },

  // Trainer ID
  trainerId:      { type: String, default: '' },

  isVerified: { type:    Boolean, default: false, },

}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);