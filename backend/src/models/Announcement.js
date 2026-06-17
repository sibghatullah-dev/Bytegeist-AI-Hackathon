import mongoose from 'mongoose';

export const ANNOUNCEMENT_PRIORITIES = ['normal', 'high', 'emergency'];

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true },
    priority: { type: String, enum: ANNOUNCEMENT_PRIORITIES, default: 'normal', index: true },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, default: null, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    readBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
  },
  { timestamps: true }
);

announcementSchema.index({ publishedAt: -1 });
announcementSchema.index({ priority: 1, isArchived: 1 });

export default mongoose.model('Announcement', announcementSchema);
