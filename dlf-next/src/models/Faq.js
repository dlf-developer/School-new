import mongoose from 'mongoose'

const FaqSchema = new mongoose.Schema(
  {
    faqId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    scope: {
      type: String,
      required: true,
      enum: ['master', 'dlf-sahibabad', 'dlf-greater-noida'],
      index: true,
    },
    category: {
      type: String,
      default: 'general',
      enum: ['general', 'cambridge', 'cbse', 'admissions', 'counselling'],
      index: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    answer: {
      type: String,
      required: true,
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: String,
      default: 'admin',
    },
  },
  {
    timestamps: true,
  }
)

FaqSchema.index({ scope: 1, category: 1, order: 1 })

export default mongoose.models.Faq || mongoose.model('Faq', FaqSchema)
