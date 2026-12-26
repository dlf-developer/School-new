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

export async function PUT(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await BlogPost.findOne({ blogId: id })
    if (!existing) {
      return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 })
    }

    const { user, errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    const body = await request.json()
    const prevSlug = existing.slug
    if (typeof body?.slug === 'string' && body.slug.trim()) {
      const nextSlug = slugify(body.slug)
      if (!nextSlug) {
        return NextResponse.json({ error: 'Invalid URL slug.' }, { status: 400 })
      }
      if (nextSlug !== existing.slug) {
        const collision = await BlogPost.findOne({
          schoolId: existing.schoolId,
          slug: nextSlug,
          _id: { $ne: existing._id },
        })
        if (collision) {
          return NextResponse.json(
            { error: `Slug '${nextSlug}' is already in use by another post in this school.` },
            { status: 409 }
          )
        }
        existing.slug = nextSlug
      }
    }
    if (typeof body?.title === 'string') existing.title = body.title.trim()
    if (typeof body?.excerpt === 'string') existing.excerpt = body.excerpt.trim()
    if (typeof body?.date === 'string') existing.date = body.date.trim()
    if (typeof body?.category === 'string') existing.category = body.category.trim()
    if (typeof body?.author === 'string') existing.author = body.author.trim()
    if (typeof body?.readTime === 'string') existing.readTime = body.readTime.trim()
    if (typeof body?.image === 'string') existing.image = body.image.trim()
    if (typeof body?.contentHtml === 'string') existing.contentHtml = body.contentHtml
    if (typeof body?.plainText === 'string') existing.plainText = body.plainText
    if (typeof body?.metaTitle === 'string') existing.metaTitle = body.metaTitle.trim()
    if (typeof body?.metaDescription === 'string') existing.metaDescription = body.metaDescription.trim()
    if (typeof body?.metaKeywords === 'string') existing.metaKeywords = body.metaKeywords.trim()
    if (body?.status === 'draft' || body?.status === 'published') existing.status = body.status
    existing.updatedBy = user.email || 'admin'

    await existing.save()

    await logAdminAction({
      user,
      action: 'update',
      resourceType: 'blog',
      resourceId: existing.blogId,
      scope: existing.schoolId,
      summary: `Updated blog "${existing.title}" (${existing.status})`,
    })

    try {
      revalidatePath(`/school/${existing.schoolId}/blogs`)
      revalidatePath(`/school/${existing.schoolId}/blogs/${existing.slug}`)
      if (prevSlug !== existing.slug) {
        revalidatePath(`/school/${existing.schoolId}/blogs/${prevSlug}`)
      }
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      blog: {
        id: existing.blogId,
        slug: existing.slug,
        schoolId: existing.schoolId,
        title: existing.title,
        excerpt: existing.excerpt,
        date: existing.date,
        category: existing.category,
        author: existing.author,
        readTime: existing.readTime,
        image: existing.image,
        contentHtml: existing.contentHtml,
        metaTitle: existing.metaTitle || '',
        metaDescription: existing.metaDescription || '',
        metaKeywords: existing.metaKeywords || '',
        status: existing.status,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to update blog post.' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await BlogPost.findOne({ blogId: id })
    if (!existing) {
      return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 })
    }

    const { user, errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    await BlogPost.deleteOne({ _id: existing._id })
    await logAdminAction({
      user,
      action: 'delete',
      resourceType: 'blog',
      resourceId: id,
      scope: existing.schoolId,
      summary: `Deleted blog "${existing.title}"`,
    })
    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to delete blog post.' }, { status: 500 })
  }
}
