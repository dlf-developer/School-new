import mongoose from 'mongoose'

const CounsellingRequestSchema = new mongoose.Schema(
  {
    schoolId: {
      type: String,
      required: true,
      enum: ['dlf-sahibabad', 'dlf-greater-noida', 'master'],
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      default: 'parent',
      trim: true,
    },
    category: {
      type: String,
      default: 'academic',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      default: 'new',
      enum: ['new', 'reviewed', 'contacted', 'archived'],
      index: true,
    },
    adminNotes: {
      type: String,
      default: '',
      trim: true,
    },
    updatedBy: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
)

export default mongoose.models.CounsellingRequest ||
  mongoose.model('CounsellingRequest', CounsellingRequestSchema)
