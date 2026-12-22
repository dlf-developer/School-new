import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import DisclosureDoc from '@/models/DisclosureDoc'

export async function PUT(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await DisclosureDoc.findOne({ docId: id })
    if (!existing) {
      return NextResponse.json({ error: 'Disclosure document not found.' }, { status: 404 })
    }

    const { user, errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    const body = await request.json()
    if (typeof body?.title === 'string') existing.title = body.title.trim()
    if (typeof body?.code === 'string') existing.code = body.code.trim()
    if (typeof body?.category === 'string') existing.category = body.category.trim()
    if (typeof body?.pdfUrl === 'string') existing.pdfUrl = body.pdfUrl.trim()
    if (typeof body?.academicYear === 'string') existing.academicYear = body.academicYear.trim()
    if (typeof body?.order === 'number') existing.order = body.order
    if (typeof body?.isPublished === 'boolean') existing.isPublished = body.isPublished
    existing.updatedBy = user.email || 'admin'

    await existing.save()

    try {
      revalidatePath(`/school/${existing.schoolId}/disclosures`)
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      document: {
        id: existing.docId,
        schoolId: existing.schoolId,
        title: existing.title,
        code: existing.code,
        category: existing.category,
        pdfUrl: existing.pdfUrl,
        academicYear: existing.academicYear,
        order: existing.order,
        isPublished: existing.isPublished,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to update disclosure.' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await DisclosureDoc.findOne({ docId: id })
    if (!existing) {
      return NextResponse.json({ error: 'Disclosure document not found.' }, { status: 404 })
    }

    const { errorResponse } = await requireAdminUser({ requiredScope: existing.schoolId })
    if (errorResponse) return errorResponse

    await DisclosureDoc.deleteOne({ _id: existing._id })
    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to delete disclosure.' }, { status: 500 })
  }
}
