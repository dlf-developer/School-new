import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import BlogPost from '@/models/BlogPost'
import { logAdminAction } from '@/lib/audit-log'

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const schoolId = searchParams.get('schoolId')
    const slug = searchParams.get('slug')
    const includeDrafts = searchParams.get('includeDrafts') === 'true'

    await connectToDatabase()

    const query = {}
    if (schoolId) query.schoolId = schoolId
    if (slug) query.slug = slug
    if (!includeDrafts) query.status = 'published'

    const blogs = await BlogPost.find(query).sort({ createdAt: -1 }).lean()

    return NextResponse.json({
      success: true,
      blogs: blogs.map((b) => ({
        id: b.blogId,
        slug: b.slug,
        schoolId: b.schoolId,
        schoolName: b.schoolName,
        title: b.title,
        excerpt: b.excerpt,
        date: b.date,
        category: b.category,
        author: b.author,
        readTime: b.readTime,
        image: b.image,
        headings: b.headings || [],
        contentHtml: b.contentHtml,
        plainText: b.plainText,
        metaTitle: b.metaTitle || '',
        metaDescription: b.metaDescription || '',
        metaKeywords: b.metaKeywords || '',
        status: b.status,
      })),
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch blogs.' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const schoolId = body?.schoolId || 'dlf-sahibabad'

    const { user, errorResponse } = await requireAdminUser({ requiredScope: schoolId })
    if (errorResponse) return errorResponse

    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    if (!title) {
      return NextResponse.json({ error: 'Blog title is required.' }, { status: 400 })
    }

    const baseSlug = slugify(body?.slug || title) || `post-${Date.now()}`
    await connectToDatabase()

    const existingSlug = await BlogPost.findOne({ schoolId, slug: baseSlug })
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug

    const created = await BlogPost.create({
      blogId: finalSlug,
      schoolId,
      slug: finalSlug,
      schoolName:
        body?.schoolName ||
        (schoolId === 'dlf-greater-noida' ? 'DLF World School' : 'DLF Public School'),
      title,
      excerpt: body?.excerpt?.trim() || '',
      date:
        body?.date?.trim() ||
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      category: body?.category?.trim() || 'General',
      author: body?.author?.trim() || 'School Editorial Team',
      readTime: body?.readTime?.trim() || '5 min read',
      image: body?.image?.trim() || '',
      headings: Array.isArray(body?.headings) ? body.headings : [],
      contentHtml: body?.contentHtml || '',
      plainText: body?.plainText || '',
      metaTitle: body?.metaTitle?.trim() || '',
      metaDescription: body?.metaDescription?.trim() || '',
      metaKeywords: body?.metaKeywords?.trim() || '',
      status: body?.status === 'draft' ? 'draft' : 'published',
      updatedBy: user.email || 'admin',
    })

    try {
      revalidatePath(`/school/${schoolId}/blogs`)
      revalidatePath(`/school/${schoolId}/blogs/${finalSlug}`)
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'create',
      resourceType: 'blog',
      resourceId: created.blogId,
      scope: schoolId,
      summary: `Created blog "${created.title}" (${created.status})`,
    })

    return NextResponse.json(
      {
        success: true,
        blog: {
          id: created.blogId,
          slug: created.slug,
          schoolId: created.schoolId,
          schoolName: created.schoolName,
          title: created.title,
          excerpt: created.excerpt,
          date: created.date,
          category: created.category,
          author: created.author,
          readTime: created.readTime,
          image: created.image,
          contentHtml: created.contentHtml,
          metaTitle: created.metaTitle || '',
          metaDescription: created.metaDescription || '',
          metaKeywords: created.metaKeywords || '',
          status: created.status,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to create blog post.' }, { status: 500 })
  }
}
