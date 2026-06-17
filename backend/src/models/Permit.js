import mongoose from 'mongoose';
import Counter from './Counter.js';

export const PERMIT_TYPES = ['construction', 'event', 'business_license'];

export const PERMIT_STATUSES = [
  'draft',
  'submitted',
  'doc_verification',
  'inspection_scheduled',
  'approved',
  'rejected',
];

export const PERMIT_TYPE_CODES = {
  construction: 'CON',
  event: 'EVT',
  business_license: 'BIZ',
};

const documentSchema = new mongoose.Schema(
  {
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    path: String,
  },
  { _id: false }
);

const certificateSchema = new mongoose.Schema(
  {
    permitNumber: String,
    qrPayload: String,
    issuedAt: Date,
    expiresAt: Date,
    pdfPath: String,
  },
  { _id: false }
);

const permitSchema = new mongoose.Schema(
  {
    permitId: { type: String, unique: true, sparse: true, index: true },
    type: { type: String, enum: PERMIT_TYPES, required: true, index: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    formData: { type: mongoose.Schema.Types.Mixed, default: {} },
    documents: { type: [documentSchema], default: [] },
    status: { type: String, enum: PERMIT_STATUSES, default: 'draft', index: true },
    statusHistory: {
      type: [
        new mongoose.Schema(
          {
            status: { type: String, enum: PERMIT_STATUSES },
            changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
            note: String,
            at: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    rejectionReason: { type: String, default: '' },
    inspectionDate: { type: Date, default: null },
    inspector: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    fee: { type: Number, default: 0 },
    paymentReceiptPath: { type: String, default: '' },
    certificate: { type: certificateSchema, default: null },
  },
  { timestamps: true }
);

permitSchema.index({ applicant: 1, createdAt: -1 });
permitSchema.index({ status: 1, type: 1 });

permitSchema.statics.generatePermitId = async function (type) {
  const code = PERMIT_TYPE_CODES[type] || 'PRM';
  const year = new Date().getFullYear();
  const seq = await Counter.next(`permit:${code}:${year}`);
  return `${code}-${year}-${String(seq).padStart(5, '0')}`;
};

export default mongoose.model('Permit', permitSchema);
