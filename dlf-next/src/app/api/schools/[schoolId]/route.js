import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import School from '@/models/School'
import { requireAdminUser } from '@/lib/auth'
import { schoolsData as defaultSchools } from '@/data/schoolsData'
import { logAdminAction } from '@/lib/audit-log'
import { isSafeUrl } from '@/lib/url-validation'

export async function GET(request, { params }) {
  try {
    const { schoolId } = await params
    await connectToDatabase()

    const schoolDoc = await School.findOne({ schoolId }).lean()
    if (schoolDoc && schoolDoc.data) {
      return NextResponse.json({ success: true, schoolId, data: schoolDoc.data })
    }

    if (defaultSchools[schoolId]) {
      return NextResponse.json({ success: true, schoolId, data: defaultSchools[schoolId] })
    }

    return NextResponse.json({ error: 'School not found' }, { status: 404 })
  } catch (error) {
    console.warn(`MongoDB error for school:`, error.message)
    const { schoolId } = await params
    if (defaultSchools[schoolId]) {
      return NextResponse.json({ success: true, schoolId, data: defaultSchools[schoolId] })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(request, { params }) {
  try {
    const { schoolId } = await params
    const { user, errorResponse } = await requireAdminUser({ requiredScope: schoolId })
    if (errorResponse) return errorResponse

    const body = await request.json()
    const payloadData = body.data !== undefined ? body.data : body

    // Validate unsafe URLs in contactInfo and admissionsDetails before saving
    const regUrl = String(payloadData?.admissionsDetails?.registrationUrl || '').trim()
    if (regUrl && !isSafeUrl(regUrl, { allowRelative: false })) {
      return NextResponse.json(
        { error: 'Invalid admissions registration URL. Use http:// or https://.' },
        { status: 400 }
      )
    }
    const contact = payloadData?.contactInfo
    if (contact && typeof contact === 'object') {
      const urlFields = ['mapUrl', 'registrationUrl', 'facebook', 'instagram', 'youtube', 'linkedin', 'twitter']
      for (const f of urlFields) {
        const val = String(contact[f] || '').trim()
        if (val && !isSafeUrl(val)) {
          return NextResponse.json(
            { error: `Invalid URL protocol in contactInfo.${f}.` },
            { status: 400 }
          )
        }
      }
    }

    await connectToDatabase()

    const updated = await School.findOneAndUpdate(
      { schoolId },
      {
        schoolId,
        name: payloadData?.name || body.name || schoolId,
        data: payloadData,
        updatedBy: user.email || 'admin',
      },
      { upsert: true, new: true }
    )

    try {
      revalidatePath(`/school/${schoolId}`)
      revalidatePath(`/school/${schoolId}/[...slug]`, 'page')
    } catch (revalErr) {
      console.warn('Revalidation warning:', revalErr.message)
    }

    await logAdminAction({
      user,
      action: 'update',
      resourceType: 'school',
      resourceId: schoolId,
      scope: schoolId,
      summary: `Updated branch data for ${updated.name || schoolId}`,
    })

    return NextResponse.json({
      success: true,
      message: `School '${schoolId}' updated in database successfully`,
      data: updated.data,
    })
  } catch (error) {
    console.error(`Failed to update school:`, error)
    return NextResponse.json(
      { error: error.message || 'Failed to update school' },
      { status: 500 }
    )
  }
}
