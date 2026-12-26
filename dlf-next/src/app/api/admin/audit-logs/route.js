import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import AuditLog from '@/models/AuditLog'

const PAGE_SIZE = 50

export async function GET(request) {
  const { errorResponse } = await requireAdminUser({ roles: ['superadmin'] })
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const resourceType = String(searchParams.get('resourceType') || '').trim()
    const action = String(searchParams.get('action') || '').trim()
    const scope = String(searchParams.get('scope') || '').trim()
    const actorEmail = String(searchParams.get('actorEmail') || '').trim()

    const query = {}
    if (resourceType && resourceType !== 'all') query.resourceType = resourceType
    if (action && action !== 'all') query.action = action
    if (scope && scope !== 'all') query.scope = scope
    if (actorEmail) {
      query.actorEmail = { $regex: actorEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
    }

    await connectToDatabase()
    const [total, logs] = await Promise.all([
      AuditLog.countDocuments(query),
      AuditLog.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean(),
    ])

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l._id.toString(),
        actorEmail: l.actorEmail,
        actorRole: l.actorRole,
        action: l.action,
        resourceType: l.resourceType,
        resourceId: l.resourceId || '',
        scope: l.scope || 'all',
        summary: l.summary,
        createdAt: l.createdAt,
      })),
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      },
    })
  } catch (error) {
    console.error('GET /api/admin/audit-logs error:', error)
    return NextResponse.json({ error: 'Failed to load activity logs.' }, { status: 500 })
  }
}
