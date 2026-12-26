import { NextResponse } from 'next/server'
import { verifyJwtEdge } from '@/lib/jwt-edge'
import {
  getActivePortal,
  isSchoolCleanPath,
  resolveCanonicalPortalUrl,
} from '@/utils/portalDomain'
import { DLPS_LEGACY_BLOG_SLUGS, DLWS_LEGACY_BLOG_SLUGS } from '@/data/legacyBlogSlugs'

const TOKEN_COOKIE_NAME = 'dlf_admin_token'

export async function middleware(request) {
  const { pathname, search } = request.nextUrl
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

  // Pass the public path on to the root layout so it can add that page's JSON-LD schema
  const seoHeaders = new Headers(request.headers)
  seoHeaders.set('x-seo-path', pathname)

  // Enforce strict Master vs DLPS vs DLWS domain isolation on live portal hosts
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase()
  const activePortal = getActivePortal(host)
  if (activePortal) {
    if (activePortal === 'dlf-sahibabad' || activePortal === 'dlf-greater-noida') {
      const targetOrigin =
        activePortal === 'dlf-greater-noida' ? 'https://www.dlws.edu.in' : 'https://dlps.co.in'
      if (pathname === '/blog.html') {
        return NextResponse.redirect(new URL(`${targetOrigin}/blogs${search}`), 301)
      }
      const legacyMatch = pathname.match(/^\/blog\/([^/]+)\.html$/)
      if (legacyMatch) {
        const slug = legacyMatch[1]
        const allowed =
          activePortal === 'dlf-greater-noida' ? DLWS_LEGACY_BLOG_SLUGS : DLPS_LEGACY_BLOG_SLUGS
        if (allowed.has(slug)) {
          return NextResponse.redirect(new URL(`${targetOrigin}/blogs/${slug}${search}`), 301)
        }
      }
    }

    const canonical = resolveCanonicalPortalUrl(pathname, search, '', host)
    if (canonical) {
      const redirectTarget = /^https?:\/\//i.test(canonical)
        ? new URL(canonical)
        : new URL(canonical, request.url)
      return NextResponse.redirect(redirectTarget, 307)
    }

    if (activePortal !== 'master' && isSchoolCleanPath(pathname)) {
      const rewritePath = `/school/${activePortal}${pathname === '/' ? '' : pathname}`
      return NextResponse.rewrite(new URL(`${rewritePath}${search}`, request.url), {
        request: { headers: seoHeaders },
      })
    }
  }

  return NextResponse.next({ request: { headers: seoHeaders } })
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/((?!_next/static|_next/image|favicon.ico|api/|media/).*)',
  ],
}
