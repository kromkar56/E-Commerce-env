const mongoose = require('mongoose');

const otpChallengeSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, required: true, enum: ['signup', 'login'] },
    otpHash: { type: String, required: true, select: false },
    signupData: {
      name: { type: String, maxlength: 100 },
      passwordHash: { type: String, select: false },
    },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true }
);

otpChallengeSchema.index({ email: 1, purpose: 1 }, { unique: true });

module.exports = mongoose.model('OtpChallenge', otpChallengeSchema);
