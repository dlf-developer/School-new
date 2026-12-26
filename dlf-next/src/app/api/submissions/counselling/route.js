import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import { getClientIp, checkRateLimit, recordRateLimitHit } from '@/lib/rate-limit'
import CounsellingRequest from '@/models/CounsellingRequest'

export async function POST(request) {
  try {
    const ip = getClientIp(request)
    const rateKey = `counselling:${ip}`
    const rate = checkRateLimit(rateKey, { maxAttempts: 10, windowMs: 15 * 60 * 1000 })
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests submitted. Please wait a few minutes before trying again.' },
        { status: 429 }
      )
    }

    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : ''
    const schoolId = ['dlf-sahibabad', 'dlf-greater-noida', 'master'].includes(body?.schoolId)
      ? body.schoolId
      : 'dlf-sahibabad'

    if (!name || !phone) {
      return NextResponse.json({ error: 'Name and phone number are required.' }, { status: 400 })
    }

    recordRateLimitHit(rateKey)
    await connectToDatabase()

    const created = await CounsellingRequest.create({
      schoolId,
      name,
      phone,
      role: typeof body?.role === 'string' ? body.role : 'parent',
      category: typeof body?.category === 'string' ? body.category : 'academic',
      notes: typeof body?.notes === 'string' ? body.notes.trim() : '',
      status: 'new',
    })

    return NextResponse.json(
      {
        success: true,
        id: created._id.toString(),
      },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to submit consultation request.' }, { status: 500 })
  }
}

export async function GET(request) {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(request.url)
    const schoolId = searchParams.get('schoolId')

    await connectToDatabase()
    const query = {}
    if (user.role !== 'superadmin' && user.schoolScope !== 'all') {
      query.schoolId = user.schoolScope
    } else if (schoolId && schoolId !== 'all') {
      query.schoolId = schoolId
    }

    const requests = await CounsellingRequest.find(query).sort({ createdAt: -1 }).lean()
    return NextResponse.json({
      success: true,
      requests: requests.map((r) => ({
        id: r._id.toString(),
        schoolId: r.schoolId,
        name: r.name,
        phone: r.phone,
        role: r.role,
        category: r.category,
        notes: r.notes,
        status: r.status,
        adminNotes: r.adminNotes || '',
        updatedBy: r.updatedBy || '',
        createdAt: r.createdAt,
      })),
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch requests.' }, { status: 500 })
  }
}
