import mongoose from 'mongoose';
import Counter from './Counter.js';

export const REQUEST_STATUSES = [
  'submitted',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
];

export const PRIORITIES = ['low', 'medium', 'high', 'emergency'];

const attachmentSchema = new mongoose.Schema(
  {
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    path: String,
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: REQUEST_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    ticketId: { type: String, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    priority: { type: String, enum: PRIORITIES, default: 'medium', index: true },
    location: {
      address: { type: String, default: '' },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    attachments: { type: [attachmentSchema], default: [] },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    status: { type: String, enum: REQUEST_STATUSES, default: 'submitted', index: true },
    statusHistory: { type: [statusHistorySchema], default: [] },
    slaDeadline: { type: Date, default: null, index: true },
    slaBreached: { type: Boolean, default: false, index: true },
    slaWarningSent: { type: Boolean, default: false },
    escalated: { type: Boolean, default: false },
    escalatedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    rating: { type: Number, min: 1, max: 5, default: null },
    ratingComment: { type: String, default: '' },
  },
  { timestamps: true }
);

requestSchema.index({ department: 1, status: 1 });
requestSchema.index({ submittedBy: 1, createdAt: -1 });
requestSchema.index({ createdAt: -1 });

requestSchema.statics.generateTicketId = async function (deptCode) {
  const year = new Date().getFullYear();
  const seq = await Counter.next(`request:${deptCode}:${year}`);
  return `${deptCode}-${year}-${String(seq).padStart(5, '0')}`;
};

export default mongoose.model('Request', requestSchema);
