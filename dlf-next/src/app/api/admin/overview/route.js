import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import BlogPost from '@/models/BlogPost'
import Faq from '@/models/Faq'
import Achievement from '@/models/Achievement'
import DisclosureDoc from '@/models/DisclosureDoc'
import CounsellingRequest from '@/models/CounsellingRequest'
import MediaAsset from '@/models/MediaAsset'

export async function GET() {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    await connectToDatabase()

    const isScoped =
      user.role !== 'superadmin' &&
      user.schoolScope &&
      user.schoolScope !== 'all'

    const schoolFilter = isScoped ? { schoolId: user.schoolScope } : {}
    const scopeFilter = isScoped ? { scope: { $in: [user.schoolScope, 'all'] } } : {}

    const [
      blogsTotal,
      blogsPublished,
      blogsDraft,
      faqsTotal,
      faqsActive,
      achievementsTotal,
      disclosuresTotal,
      disclosuresPublished,
      submissionsTotal,
      submissionsNew,
      mediaAll,
      mediaImage,
      mediaVideo,
      mediaPdf,
      mediaDev,
      recentSubmissions,
      recentBlogs,
    ] = await Promise.all([
      BlogPost.countDocuments(schoolFilter),
      BlogPost.countDocuments({ ...schoolFilter, status: 'published' }),
      BlogPost.countDocuments({ ...schoolFilter, status: 'draft' }),
      Faq.countDocuments(scopeFilter),
      Faq.countDocuments({ ...scopeFilter, isActive: { $ne: false } }),
      Achievement.countDocuments(schoolFilter),
      DisclosureDoc.countDocuments(schoolFilter),
      DisclosureDoc.countDocuments({ ...schoolFilter, isPublished: { $ne: false } }),
      CounsellingRequest.countDocuments(schoolFilter),
      CounsellingRequest.countDocuments({ ...schoolFilter, status: 'new' }),
      MediaAsset.countDocuments(scopeFilter),
      MediaAsset.countDocuments({ ...scopeFilter, mimeType: { $regex: '^image/', $options: 'i' } }),
      MediaAsset.countDocuments({ ...scopeFilter, mimeType: { $regex: '^video/', $options: 'i' } }),
      MediaAsset.countDocuments({ ...scopeFilter, mimeType: 'application/pdf' }),
      MediaAsset.countDocuments({ source: 'dev' }),
      CounsellingRequest.find(schoolFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .select('schoolId name phone category status createdAt')
        .lean(),
      BlogPost.find(schoolFilter)
        .sort({ updatedAt: -1 })
        .limit(5)
        .select('blogId schoolId slug title status category date updatedAt')
        .lean(),
    ])

    return NextResponse.json({
      success: true,
      counts: {
        blogs: { total: blogsTotal, published: blogsPublished, draft: blogsDraft },
        faqs: { total: faqsTotal, active: faqsActive },
        achievements: { total: achievementsTotal },
        disclosures: { total: disclosuresTotal, published: disclosuresPublished },
        submissions: { total: submissionsTotal, new: submissionsNew },
        media: {
          all: mediaAll,
          image: mediaImage,
          video: mediaVideo,
          pdf: mediaPdf,
          dev: user.role === 'superadmin' ? mediaDev : 0,
        },
      },
      recentSubmissions: recentSubmissions.map((r) => ({
        id: r._id.toString(),
        schoolId: r.schoolId,
        name: r.name,
        phone: r.phone,
        category: r.category,
        status: r.status,
        createdAt: r.createdAt,
      })),
      recentBlogs: recentBlogs.map((b) => ({
        id: b.blogId,
        schoolId: b.schoolId,
        slug: b.slug,
        title: b.title,
        status: b.status,
        category: b.category,
        date: b.date,
        updatedAt: b.updatedAt,
      })),
    })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load dashboard overview.' },
      { status: 500 }
    )
  }
}
