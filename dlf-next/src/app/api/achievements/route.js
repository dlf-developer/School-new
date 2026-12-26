import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import Achievement from '@/models/Achievement'
import { logAdminAction } from '@/lib/audit-log'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const schoolId = searchParams.get('schoolId')
    const category = searchParams.get('category')

    await connectToDatabase()

    const query = {}
    if (schoolId && schoolId !== 'all') query.schoolId = schoolId
    if (category && category !== 'all') query.category = category

    const items = await Achievement.find(query).sort({ order: 1, createdAt: 1 }).lean()

    return NextResponse.json({
      success: true,
      achievements: items.map((item) => ({
        id: item.achievementId,
        schoolId: item.schoolId,
        category: item.category,
        title: item.title,
        caption: item.caption,
        image: item.image,
        year: item.year,
        order: item.order,
        isFeatured: item.isFeatured,
      })),
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to load achievements.' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const schoolId = body?.schoolId || 'dlf-sahibabad'

    const { user, errorResponse } = await requireAdminUser({ requiredScope: schoolId })
    if (errorResponse) return errorResponse

    const category = typeof body?.category === 'string' ? body.category.trim() : ''
    const caption = typeof body?.caption === 'string' ? body.caption.trim() : ''
    const image = typeof body?.image === 'string' ? body.image.trim() : ''

    if (!category || !caption || !image) {
      return NextResponse.json(
        { error: 'Category, caption, and image are required.' },
        { status: 400 }
      )
    }

    await connectToDatabase()
    const achievementId = `ach-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const count = await Achievement.countDocuments({ schoolId })

    const created = await Achievement.create({
      achievementId,
      schoolId,
      category,
      title: body?.title?.trim() || '',
      caption,
      image,
      year: body?.year?.trim() || '',
      order: typeof body?.order === 'number' ? body.order : count,
      isFeatured: Boolean(body?.isFeatured),
      updatedBy: user.email || 'admin',
    })

    try {
      revalidatePath(`/school/${schoolId}/winning-school`)
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'create',
      resourceType: 'achievement',
      resourceId: created.achievementId,
      scope: schoolId,
      summary: `Created achievement (${created.category}): "${created.caption.slice(0, 80)}"`,
    })

    return NextResponse.json(
      {
        success: true,
        achievement: {
          id: created.achievementId,
          schoolId: created.schoolId,
          category: created.category,
          title: created.title,
          caption: created.caption,
          image: created.image,
          year: created.year,
          order: created.order,
          isFeatured: created.isFeatured,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to create achievement.' }, { status: 500 })
  }
}
