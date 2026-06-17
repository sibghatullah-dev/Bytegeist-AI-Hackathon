import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 8 },
    description: { type: String, default: '' },
    slaHoursByPriority: {
      emergency: { type: Number, default: 2 },
      high: { type: Number, default: 8 },
      medium: { type: Number, default: 48 },
      low: { type: Number, default: 168 },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Department', departmentSchema);
