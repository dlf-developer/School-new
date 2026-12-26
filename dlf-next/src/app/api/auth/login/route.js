import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import AdminUser from '@/models/AdminUser'
import { hashPassword, verifyPassword, signToken, TOKEN_COOKIE_NAME } from '@/lib/auth'
import {
  getClientIp,
  checkRateLimit,
  recordRateLimitHit,
  clearRateLimit,
} from '@/lib/rate-limit'
import { logAdminAction } from '@/lib/audit-log'

export async function POST(request) {
  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Admin email and password are required.' },
        { status: 400 }
      )
    }

    const clientIp = getClientIp(request)
    const rateKey = `login:${clientIp}:${email}`
    const rateCheck = checkRateLimit(rateKey, { maxAttempts: 8, windowMs: 15 * 60 * 1000 })

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Try again in ${Math.ceil(rateCheck.retryAfterSeconds / 60)} minute(s).`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
        }
      )
    }

    await connectToDatabase()

    let user = await AdminUser.findOne({ email })

    // First-time bootstrap: only if zero admin users exist in MongoDB and env credentials match
    if (!user) {
      const totalAdmins = await AdminUser.countDocuments()
      const envEmail = process.env.ADMIN_DEFAULT_EMAIL?.trim().toLowerCase()
      const envPassword = process.env.ADMIN_DEFAULT_PASSWORD

      if (totalAdmins === 0 && envEmail && envPassword && email === envEmail && password === envPassword) {
        const hashedPassword = await hashPassword(envPassword)
        user = await AdminUser.create({
          email: envEmail,
          password: hashedPassword,
          name: 'DLF Master Admin',
          role: 'superadmin',
          schoolScope: 'all',
          isActive: true,
          lastLoginAt: new Date(),
        })
      } else {
        recordRateLimitHit(rateKey)
        return NextResponse.json({ error: 'Invalid admin credentials.' }, { status: 401 })
      }
    } else {
      if (user.isActive === false) {
        return NextResponse.json(
          { error: 'This admin account is deactivated. Contact a superadmin.' },
          { status: 403 }
        )
      }

      const isMatch = await verifyPassword(password, user.password)
      if (!isMatch) {
        recordRateLimitHit(rateKey)
        return NextResponse.json({ error: 'Invalid admin credentials.' }, { status: 401 })
      }

      user.lastLoginAt = new Date()
      await user.save()
    }

    clearRateLimit(rateKey)

    await logAdminAction({
      user: { email: user.email, role: user.role, schoolScope: user.schoolScope || 'all' },
      action: 'login',
      resourceType: 'auth',
      resourceId: user._id.toString(),
      scope: user.schoolScope || 'all',
      summary: `Admin signed in (${user.email})`,
    })

    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      schoolScope: user.schoolScope || 'all',
      name: user.name,
    })

    const response = NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        schoolScope: user.schoolScope || 'all',
      },
    })

    response.cookies.set(TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Authentication failed. Check server configuration and database connection.' },
      { status: 500 }
    )
  }
}
