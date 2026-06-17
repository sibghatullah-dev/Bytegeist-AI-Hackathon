import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    isInternal: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

commentSchema.index({ request: 1, createdAt: 1 });

export default mongoose.model('Comment', commentSchema);
