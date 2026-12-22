import mongoose from 'mongoose'

const DisclosureDocSchema = new mongoose.Schema(
  {
    docId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    schoolId: {
      type: String,
      required: true,
      enum: ['dlf-sahibabad', 'dlf-greater-noida'],
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'Statutory Compliance',
      trim: true,
    },
    pdfUrl: {
      type: String,
      default: '',
      trim: true,
    },
    academicYear: {
      type: String,
      default: '2026-27',
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isPublished: {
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

DisclosureDocSchema.index({ schoolId: 1, order: 1 })

export default mongoose.models.DisclosureDoc || mongoose.model('DisclosureDoc', DisclosureDocSchema)
