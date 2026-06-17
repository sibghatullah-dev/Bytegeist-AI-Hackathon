import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'status_change',
  'comment',
  'sla_warning',
  'sla_breach',
  'escalation',
  'permit_update',
  'announcement',
  'event',
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    relatedTo: {
      kind: { type: String, default: '' },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    isRead: { type: Boolean, default: false, index: true },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
