import mongoose from 'mongoose'

const SeoOverrideSchema = new mongoose.Schema(
  {
    siteKey: {
      type: String,
      required: true,
      enum: ['dlfgroup', 'dlps', 'dlws'],
      index: true,
    },
    path: {
      type: String,
      required: true,
      trim: true,
    },
    metaTitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 180,
    },
    metaDescription: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    metaKeywords: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    ogImage: {
      type: String,
      default: '',
      trim: true,
    },
    noIndex: {
      type: Boolean,
      default: false,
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

SeoOverrideSchema.index({ siteKey: 1, path: 1 }, { unique: true })

export default mongoose.models.SeoOverride || mongoose.model('SeoOverride', SeoOverrideSchema)
