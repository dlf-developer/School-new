import mongoose from 'mongoose'

const AuditLogSchema = new mongoose.Schema(
  {
    actorEmail: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    actorRole: {
      type: String,
      default: 'editor',
      trim: true,
    },
    action: {
      type: String,
      required: true,
      enum: ['create', 'update', 'delete', 'reset', 'upload', 'login', 'cleanup'],
      index: true,
    },
    resourceType: {
      type: String,
      required: true,
      enum: [
        'school',
        'section',
        'blog',
        'faq',
        'achievement',
        'disclosure',
        'media',
        'submission',
        'seo',
        'user',
        'auth',
      ],
      index: true,
    },
    resourceId: {
      type: String,
      default: '',
      trim: true,
    },
    scope: {
      type: String,
      default: 'all',
      trim: true,
      index: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
      expires: 60 * 60 * 24 * 180, // Retain 180 days automatically
    },
  },
  {
    versionKey: false,
  }
)

export default mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema)
