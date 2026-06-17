import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['resident', 'staff', 'dept_admin', 'super_admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'resident', index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    staffId: { type: String, default: null, sparse: true, index: true },
    phone: { type: String, default: '' },
    profilePhoto: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
    otpCode: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null, select: false },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: null, select: false },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    refreshTokenHash: { type: String, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 10);
};

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toSafeJSON = function () {
  const { _id, name, email, role, department, staffId, phone, profilePhoto, isVerified, twoFactorEnabled, createdAt } = this;
  return { id: _id, name, email, role, department, staffId, phone, profilePhoto, isVerified, twoFactorEnabled, createdAt };
};

export default mongoose.model('User', userSchema);
