import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import DisclosureDoc from '@/models/DisclosureDoc'
import { logAdminAction } from '@/lib/audit-log'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const schoolId = searchParams.get('schoolId')
    const includeUnpublished = searchParams.get('includeUnpublished') === 'true'

    await connectToDatabase()

    const query = {}
    if (schoolId) query.schoolId = schoolId
    if (!includeUnpublished) query.isPublished = true

    const docs = await DisclosureDoc.find(query).sort({ order: 1, createdAt: 1 }).lean()

    return NextResponse.json({
      success: true,
      documents: docs.map((d) => ({
        id: d.docId,
        schoolId: d.schoolId,
        title: d.title,
        code: d.code,
        category: d.category,
        pdfUrl: d.pdfUrl,
        academicYear: d.academicYear,
        order: d.order,
        isPublished: d.isPublished,
      })),
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to load disclosures.' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const schoolId = body?.schoolId || 'dlf-sahibabad'

    const { user, errorResponse } = await requireAdminUser({ requiredScope: schoolId })
    if (errorResponse) return errorResponse

    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const code = typeof body?.code === 'string' ? body.code.trim() : ''
    if (!title || !code) {
      return NextResponse.json({ error: 'Title and document code are required.' }, { status: 400 })
    }

    await connectToDatabase()
    const docId = `disc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const count = await DisclosureDoc.countDocuments({ schoolId })

    const created = await DisclosureDoc.create({
      docId,
      schoolId,
      title,
      code,
      category: body?.category?.trim() || 'Statutory Compliance',
      pdfUrl: body?.pdfUrl?.trim() || '',
      academicYear: body?.academicYear?.trim() || '2026-27',
      order: typeof body?.order === 'number' ? body.order : count,
      isPublished: body?.isPublished !== false,
      updatedBy: user.email || 'admin',
    })

    try {
      revalidatePath(`/school/${schoolId}/disclosures`)
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'create',
      resourceType: 'disclosure',
      resourceId: created.docId,
      scope: schoolId,
      summary: `Created disclosure ${created.code}: "${created.title.slice(0, 80)}"`,
    })

    return NextResponse.json(
      {
        success: true,
        document: {
          id: created.docId,
          schoolId: created.schoolId,
          title: created.title,
          code: created.code,
          category: created.category,
          pdfUrl: created.pdfUrl,
          academicYear: created.academicYear,
          order: created.order,
          isPublished: created.isPublished,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to create disclosure.' }, { status: 500 })
  }
}
