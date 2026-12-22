import mongoose from 'mongoose'

const BlogPostSchema = new mongoose.Schema(
  {
    blogId: {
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
    slug: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    schoolName: {
      type: String,
      default: '',
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    excerpt: {
      type: String,
      default: '',
      trim: true,
    },
    date: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: 'General',
      trim: true,
      index: true,
    },
    author: {
      type: String,
      default: 'School Editorial Team',
      trim: true,
    },
    readTime: {
      type: String,
      default: '5 min read',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    headings: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    contentHtml: {
      type: String,
      default: '',
    },
    plainText: {
      type: String,
      default: '',
    },
    metaTitle: {
      type: String,
      default: '',
      trim: true,
    },
    metaDescription: {
      type: String,
      default: '',
      trim: true,
    },
    metaKeywords: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      default: 'published',
      enum: ['published', 'draft'],
      index: true,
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

BlogPostSchema.index({ schoolId: 1, slug: 1 }, { unique: true })

export default mongoose.models.BlogPost || mongoose.model('BlogPost', BlogPostSchema)
