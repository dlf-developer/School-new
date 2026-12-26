import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import CounsellingRequest from '@/models/CounsellingRequest'
import { logAdminAction } from '@/lib/audit-log'

const VALID_STATUSES = new Set(['new', 'reviewed', 'contacted', 'archived'])

export async function PATCH(request, { params }) {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const { id } = await params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid submission ID.' }, { status: 400 })
    }

    await connectToDatabase()
    const doc = await CounsellingRequest.findById(id)
    if (!doc) {
      return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 })
    }

    if (
      user.role !== 'superadmin' &&
      user.schoolScope !== 'all' &&
      doc.schoolId !== user.schoolScope
    ) {
      return NextResponse.json({ error: 'Forbidden for this branch scope.' }, { status: 403 })
    }

    const body = await request.json()
    if (body?.status !== undefined) {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json({ error: 'Invalid enquiry status.' }, { status: 400 })
      }
      doc.status = body.status
    }
    if (typeof body?.adminNotes === 'string') {
      doc.adminNotes = body.adminNotes.trim().slice(0, 2000)
    }
    doc.updatedBy = user.email || 'admin'
    await doc.save()

    await logAdminAction({
      user,
      action: 'update',
      resourceType: 'submission',
      resourceId: doc._id.toString(),
      scope: doc.schoolId,
      summary: `Updated counselling enquiry from ${doc.name} (status: ${doc.status})`,
    })

    return NextResponse.json({
      success: true,
      request: {
        id: doc._id.toString(),
        schoolId: doc.schoolId,
        name: doc.name,
        phone: doc.phone,
        role: doc.role,
        category: doc.category,
        notes: doc.notes,
        status: doc.status,
        adminNotes: doc.adminNotes || '',
        updatedBy: doc.updatedBy || '',
        createdAt: doc.createdAt,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update enquiry.' },
      { status: 500 }
    )
  }
}

export async function DELETE(request, { params }) {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const { id } = await params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid submission ID.' }, { status: 400 })
    }

    await connectToDatabase()
    const doc = await CounsellingRequest.findById(id)
    if (!doc) {
      return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 })
    }

    if (
      user.role !== 'superadmin' &&
      user.schoolScope !== 'all' &&
      doc.schoolId !== user.schoolScope
    ) {
      return NextResponse.json({ error: 'Forbidden for this branch scope.' }, { status: 403 })
    }

    await CounsellingRequest.deleteOne({ _id: doc._id })
    await logAdminAction({
      user,
      action: 'delete',
      resourceType: 'submission',
      resourceId: id,
      scope: doc.schoolId,
      summary: `Deleted counselling enquiry from ${doc.name}`,
    })
    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete enquiry.' },
      { status: 500 }
    )
  }
}
