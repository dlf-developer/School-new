import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import BlogPost from '@/models/BlogPost'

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

    try {
      revalidatePath(`/school/${existing.schoolId}/blogs`)
      revalidatePath(`/school/${existing.schoolId}/blogs/${existing.slug}`)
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

    const { errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    await BlogPost.deleteOne({ _id: existing._id })
    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to delete blog post.' }, { status: 500 })
  }
}
