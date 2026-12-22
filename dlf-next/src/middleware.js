import { NextResponse } from 'next/server'
import { verifyJwtEdge } from '@/lib/jwt-edge'

const TOKEN_COOKIE_NAME = 'dlf_admin_token'

export async function middleware(request) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(TOKEN_COOKIE_NAME)?.value
  const secret = process.env.JWT_SECRET

  const session = token && secret ? await verifyJwtEdge(token, secret) : null

  // Protect /api/admin/* endpoints
  if (pathname.startsWith('/api/admin')) {
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized. Valid admin session required.' },
        { status: 401 }
      )
    }
    return NextResponse.next()
  }

  // Protect /admin/* pages (excluding /admin/login)
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    if (!session) {
      const loginUrl = new URL('/admin/login', request.url)
      const response = NextResponse.redirect(loginUrl)
      if (token) {
        response.cookies.delete(TOKEN_COOKIE_NAME)
      }
      return response
    }
    return NextResponse.next()
  }

  // Redirect already-authenticated admins away from /admin/login
  if (pathname === '/admin/login' && session) {
    const adminUrl = new URL('/admin', request.url)
    return NextResponse.redirect(adminUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
