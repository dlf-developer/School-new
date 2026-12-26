import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import AdminUser from '@/models/AdminUser'
import { hashPassword, requireAdminUser } from '@/lib/auth'
import { logAdminAction } from '@/lib/audit-log'

const VALID_ROLES = ['superadmin', 'editor']
const VALID_SCOPES = ['all', 'master', 'dlf-sahibabad', 'dlf-greater-noida']

export async function GET() {
  const { errorResponse } = await requireAdminUser({ roles: ['superadmin'] })
  if (errorResponse) return errorResponse

  try {
    await connectToDatabase()
    const users = await AdminUser.find({})
      .select('-password')
      .sort({ createdAt: -1 })
      .lean()

    return NextResponse.json({
      success: true,
      users: users.map((u) => ({
        id: u._id.toString(),
        email: u.email,
        name: u.name,
        role: u.role,
        schoolScope: u.schoolScope || 'all',
        isActive: u.isActive !== false,
        lastLoginAt: u.lastLoginAt || null,
        createdAt: u.createdAt,
      })),
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to list admin users' }, { status: 500 })
  }
}

export async function POST(request) {
  const { user: currentUser, errorResponse } = await requireAdminUser({ roles: ['superadmin'] })
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const name = typeof body?.name === 'string' ? body.name.trim() : 'DLF Editor'
    const role = VALID_ROLES.includes(body?.role) ? body.role : 'editor'
    const schoolScope = VALID_SCOPES.includes(body?.schoolScope) ? body.schoolScope : 'all'

    if (!email || !password || password.length < 8) {
      return NextResponse.json(
        { error: 'Valid email and password (minimum 8 characters) are required.' },
        { status: 400 }
      )
    }

    await connectToDatabase()
    const existing = await AdminUser.findOne({ email })
    if (existing) {
      return NextResponse.json({ error: 'An admin user with this email already exists.' }, { status: 409 })
    }

    const hashedPassword = await hashPassword(password)
    const created = await AdminUser.create({
      email,
      password: hashedPassword,
      name: name || 'DLF Editor',
      role,
      schoolScope,
      isActive: true,
    })

    await logAdminAction({
      user: currentUser,
      action: 'create',
      resourceType: 'user',
      resourceId: created._id.toString(),
      scope: created.schoolScope,
      summary: `Created ${created.role} account ${created.email} (scope: ${created.schoolScope})`,
    })

    return NextResponse.json(
      {
        success: true,
        user: {
          id: created._id.toString(),
          email: created.email,
          name: created.name,
          role: created.role,
          schoolScope: created.schoolScope,
          isActive: created.isActive,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to create admin user' }, { status: 500 })
  }
}

export async function PATCH(request) {
  const { user: currentUser, errorResponse } = await requireAdminUser({ roles: ['superadmin'] })
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const targetId = body?.id
    if (!targetId) {
      return NextResponse.json({ error: 'Target user id is required.' }, { status: 400 })
    }

    if (targetId === currentUser.userId && body?.isActive === false) {
      return NextResponse.json(
        { error: 'You cannot deactivate your own currently signed-in account.' },
        { status: 400 }
      )
    }

    await connectToDatabase()
    const target = await AdminUser.findById(targetId)
    if (!target) {
      return NextResponse.json({ error: 'Admin user not found.' }, { status: 404 })
    }

    if (typeof body?.name === 'string' && body.name.trim()) {
      target.name = body.name.trim()
    }
    if (VALID_ROLES.includes(body?.role)) {
      target.role = body.role
    }
    if (VALID_SCOPES.includes(body?.schoolScope)) {
      target.schoolScope = body.schoolScope
    }
    if (typeof body?.isActive === 'boolean') {
      target.isActive = body.isActive
    }
    if (typeof body?.newPassword === 'string' && body.newPassword.length >= 8) {
      target.password = await hashPassword(body.newPassword)
    }

    await target.save()

    await logAdminAction({
      user: currentUser,
      action: 'update',
      resourceType: 'user',
      resourceId: target._id.toString(),
      scope: target.schoolScope,
      summary: `Updated admin account ${target.email} (active: ${target.isActive})`,
    })

    return NextResponse.json({
      success: true,
      user: {
        id: target._id.toString(),
        email: target.email,
        name: target.name,
        role: target.role,
        schoolScope: target.schoolScope,
        isActive: target.isActive,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to update admin user' }, { status: 500 })
  }
}
