import mongoose from 'mongoose'

const MediaAssetSchema = new mongoose.Schema(
  {
    assetId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
    },
    storedPath: {
      type: String,
      default: '',
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'pdf'],
      default: 'image',
      index: true,
    },
    source: {
      type: String,
      enum: ['dlf-media', 'production', 'dev'],
      default: 'production',
      index: true,
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    scope: {
      type: String,
      default: 'all',
      enum: ['all', 'master', 'dlf-sahibabad', 'dlf-greater-noida'],
      index: true,
    },
    slotKey: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    altText: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: String,
      default: 'admin',
    },
  },
  {
    timestamps: true,
  }
)

export default mongoose.models.MediaAsset || mongoose.model('MediaAsset', MediaAssetSchema)
