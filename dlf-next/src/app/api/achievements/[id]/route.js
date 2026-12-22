import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import Achievement from '@/models/Achievement'

export async function PUT(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await Achievement.findOne({ achievementId: id })
    if (!existing) {
      return NextResponse.json({ error: 'Achievement not found.' }, { status: 404 })
    }

    const { user, errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    const body = await request.json()
    if (typeof body?.category === 'string') existing.category = body.category.trim()
    if (typeof body?.title === 'string') existing.title = body.title.trim()
    if (typeof body?.caption === 'string') existing.caption = body.caption.trim()
    if (typeof body?.image === 'string') existing.image = body.image.trim()
    if (typeof body?.year === 'string') existing.year = body.year.trim()
    if (typeof body?.order === 'number') existing.order = body.order
    if (typeof body?.isFeatured === 'boolean') existing.isFeatured = body.isFeatured
    existing.updatedBy = user.email || 'admin'

    await existing.save()

    try {
      revalidatePath(`/school/${existing.schoolId}/winning-school`)
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      achievement: {
        id: existing.achievementId,
        schoolId: existing.schoolId,
        category: existing.category,
        title: existing.title,
        caption: existing.caption,
        image: existing.image,
        year: existing.year,
        order: existing.order,
        isFeatured: existing.isFeatured,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to update achievement.' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await Achievement.findOne({ achievementId: id })
    if (!existing) {
      return NextResponse.json({ error: 'Achievement not found.' }, { status: 404 })
    }

    const { errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    await Achievement.deleteOne({ _id: existing._id })
    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to delete achievement.' }, { status: 500 })
  }
}
