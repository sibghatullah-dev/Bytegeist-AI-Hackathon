import mongoose from 'mongoose';

export const EVENT_CATEGORIES = ['health', 'infrastructure', 'culture', 'emergency'];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true },
    category: { type: String, enum: EVENT_CATEGORIES, required: true, index: true },
    location: { type: String, default: '' },
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true },
    capacity: { type: Number, default: 0, min: 0 },
    registeredCount: { type: Number, default: 0 },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bannerImage: { type: String, default: '' },
    isCancelled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

eventSchema.index({ startsAt: 1, category: 1 });

export default mongoose.model('Event', eventSchema);
