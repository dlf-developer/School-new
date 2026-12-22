import mongoose from 'mongoose'

const AchievementSchema = new mongoose.Schema(
  {
    achievementId: {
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
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    caption: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: String,
      default: '',
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isFeatured: {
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

AchievementSchema.index({ schoolId: 1, category: 1, order: 1 })

export default mongoose.models.Achievement || mongoose.model('Achievement', AchievementSchema)
