import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { connectToDatabase } from '@/lib/mongodb'
import AdminUser from '@/models/AdminUser'

export const TOKEN_COOKIE_NAME = 'dlf_admin_token'

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET environment variable must be configured (at least 16 characters).')
  }
  return secret
}

export async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(12)
  return bcrypt.hash(plainPassword, salt)
}

export async function verifyPassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword)
}

export function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '7d',
  })
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })
  } catch {
    return null
  }
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value
    if (!token) return null
    const decoded = verifyToken(token)
    if (!decoded) return null

    // Re-verify active status in MongoDB when userId is a valid ObjectId
    if (decoded.userId && mongoose.Types.ObjectId.isValid(decoded.userId)) {
      await connectToDatabase()
      const dbUser = await AdminUser.findById(decoded.userId)
        .select('email name role schoolScope isActive')
        .lean()
      if (!dbUser || dbUser.isActive === false) {
        return null
      }
      return {
        userId: dbUser._id.toString(),
        email: dbUser.email,
        name: dbUser.name,
        role: dbUser.role,
        schoolScope: dbUser.schoolScope || 'all',
      }
    }

    return decoded
  } catch {
    return null
  }
}

/**
 * Checks admin session + optional role and schoolScope authorization.
 * Returns { user, errorResponse }.
 */
export async function requireAdminUser({ roles = null, requiredScope = null } = {}) {
  const user = await getSessionUser()
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized. Valid admin session required.' },
        { status: 401 }
      ),
    }
  }

  if (Array.isArray(roles) && roles.length > 0 && !roles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden. Insufficient role permissions.' },
        { status: 403 }
      ),
    }
  }

  if (
    requiredScope &&
    user.role !== 'superadmin' &&
    user.schoolScope !== 'all' &&
    user.schoolScope !== requiredScope
  ) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Forbidden. Account does not have access to scope '${requiredScope}'.` },
        { status: 403 }
      ),
    }
  }

  return { user, errorResponse: null }
}
