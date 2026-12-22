import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import AdminUser from '@/models/AdminUser'
import { getSessionUser, hashPassword, verifyPassword } from '@/lib/auth'

export async function POST(request) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }

    const body = await request.json()
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : ''
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required.' },
        { status: 400 }
      )
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      )
    }

    await connectToDatabase()
    const user = await AdminUser.findById(session.userId)
    if (!user || user.isActive === false) {
      return NextResponse.json({ error: 'Admin account not found or inactive.' }, { status: 404 })
    }

    const isMatch = await verifyPassword(currentPassword, user.password)
    if (!isMatch) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 })
    }

    user.password = await hashPassword(newPassword)
    await user.save()

    return NextResponse.json({ success: true, message: 'Password updated successfully.' })
  } catch (error) {
    console.error('Change password error:', error)
    return NextResponse.json({ error: 'Failed to update password.' }, { status: 500 })
  }
}
