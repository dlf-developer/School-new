export const SCHOOL_HOST_MAP = {
  'dlps.co.in': 'dlf-sahibabad',
  'www.dlps.co.in': 'dlf-sahibabad',
  'dlws.edu.in': 'dlf-greater-noida',
  'www.dlws.edu.in': 'dlf-greater-noida',
}

import { DLPS_LEGACY_BLOG_SLUGS, DLWS_LEGACY_BLOG_SLUGS } from '../data/legacyBlogSlugs.js'

export const MASTER_HOSTS = new Set([
  'dlfoundation.co.in',
  'www.dlfoundation.co.in',
])

export const MASTER_ORIGIN = 'https://dlfoundation.co.in'

export const LIVE_SCHOOL_ORIGINS = {
  'dlf-sahibabad': 'https://www.dlps.co.in',
  'dlf-greater-noida': 'https://www.dlws.edu.in',
}

const MASTER_ONLY_EXACT_PATHS = new Set([
  '/thinking-school',
  '/philosophy',
  '/vision-mission',
  '/parent-partners',
  '/about-us/parent-as-partners',
  '/pedagogy',
  '/what-sets-us-apart',
  '/management',
  '/awards',
  '/news',
  '/alumni',
  '/careers',
  '/admission-enquiry',
  '/mandatory-disclosures',
  '/dlf-sahibabad/counselling',
])

function normalizeSubPath(subPath = '') {
  if (!subPath) return ''
  return subPath.startsWith('/') ? subPath : `/${subPath}`
}

/**
 * Resolves a dedicated school ID when the app is accessed through a school domain.
 */
export function getDomainSchoolId(
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
) {
  const host = String(hostname || '').toLowerCase()
  return SCHOOL_HOST_MAP[host] || null
}

/**
 * Returns the active live portal ('master', 'dlf-sahibabad', 'dlf-greater-noida'),
 * or null on non-domain hosts (localhost, staging IP) so single-origin preview keeps working.
 */
export function getActivePortal(
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
) {
  const host = String(hostname || '').toLowerCase()
  if (SCHOOL_HOST_MAP[host]) return SCHOOL_HOST_MAP[host]
  if (MASTER_HOSTS.has(host)) return 'master'
  return null
}

/**
 * Builds an in-app school route path, omitting the /school/:schoolId prefix on that school's own domain.
 */
export function schoolPath(schoolId, subPath = '') {
  const normalizedSub = normalizeSubPath(subPath)
  const domainSchool = getDomainSchoolId()
  if (domainSchool && domainSchool === schoolId) {
    return normalizedSub || '/'
  }
  return `/school/${schoolId}${normalizedSub}`
}

/**
 * Resolves an external portal URL whenever switching between live portals
 * (Master <-> DLPS <-> DLWS). Returns null on non-domain preview hosts or same-portal navigation.
 */
export function getCrossPortalHref(targetPortal, subPath = '') {
  const activePortal = getActivePortal()
  if (!activePortal || targetPortal === activePortal) return null

  const normalizedSub = normalizeSubPath(subPath)

  if (targetPortal === 'master') {
    return `${MASTER_ORIGIN}${normalizedSub || '/'}`
  }

  if (LIVE_SCHOOL_ORIGINS[targetPortal]) {
    return `${LIVE_SCHOOL_ORIGINS[targetPortal]}${normalizedSub || '/'}`
  }

  return `${MASTER_ORIGIN}/school/${targetPortal}${normalizedSub}`
}

/**
 * When accessed via a live portal domain (dlfoundation.co.in, dlps.co.in, dlws.edu.in),
 * returns the canonical full URL (cross-origin) or clean path (same-origin) if the current
 * pathname belongs to another portal. Returns null if already on the right domain/path or on preview hosts.
 */
export function resolveCanonicalPortalUrl(
  pathname = '/',
  search = '',
  hash = '',
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
) {
  const activePortal = getActivePortal(hostname)
  if (!activePortal) return null

  const rawPath = pathname || '/'
  if (
    rawPath.startsWith('/admin') ||
    rawPath.startsWith('/media-vault') ||
    rawPath.startsWith('/api') ||
    rawPath.startsWith('/media')
  ) {
    return null
  }

  const cleanPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '') || '/'

  // 0. Legacy .html blog redirects on live school domains
  if (activePortal === 'dlf-sahibabad' || activePortal === 'dlf-greater-noida') {
    const targetOrigin =
      activePortal === 'dlf-greater-noida' ? 'https://www.dlws.edu.in' : 'https://dlps.co.in'
    if (cleanPath === '/blog.html') {
      return `${targetOrigin}/blogs${search}${hash}`
    }
    const legacyPostMatch = cleanPath.match(/^\/blog\/([^/]+)\.html$/)
    if (legacyPostMatch) {
      const slug = legacyPostMatch[1]
      const allowedSlugs =
        activePortal === 'dlf-greater-noida' ? DLWS_LEGACY_BLOG_SLUGS : DLPS_LEGACY_BLOG_SLUGS
      if (allowedSlugs.has(slug)) {
        return `${targetOrigin}/blogs/${slug}${search}${hash}`
      }
    }
  }

  // 1. Any /school/:schoolId... path must resolve on that school's dedicated domain
  const schoolMatch = cleanPath.match(/^\/school\/([^/]+)(\/.*)?$/)
  if (schoolMatch && LIVE_SCHOOL_ORIGINS[schoolMatch[1]]) {
    const targetSchool = schoolMatch[1]
    const sub = schoolMatch[2] || '/'
    if (activePortal !== targetSchool) {
      return `${LIVE_SCHOOL_ORIGINS[targetSchool]}${sub}${search}${hash}`
    }
    return `${sub}${search}${hash}`
  }

  // 2. Legacy Sahibabad shortcuts on Master domain -> dlps.co.in
  if (activePortal === 'master') {
    if (cleanPath === '/academic-results') {
      return `${LIVE_SCHOOL_ORIGINS['dlf-sahibabad']}/curriculum/academic-results${search}${hash}`
    }
    if (cleanPath === '/about-us/our-campus') {
      return `${LIVE_SCHOOL_ORIGINS['dlf-sahibabad']}/campus${search}${hash}`
    }
    if (cleanPath === '/curriculum' || cleanPath.startsWith('/curriculum/')) {
      return `${LIVE_SCHOOL_ORIGINS['dlf-sahibabad']}${cleanPath}${search}${hash}`
    }
    return null
  }

  // 3. Master-exclusive routes visited on a School domain -> dlfoundation.co.in
  if (MASTER_ONLY_EXACT_PATHS.has(cleanPath) || cleanPath.startsWith('/pedagogy/')) {
    return `${MASTER_ORIGIN}${cleanPath}${search}${hash}`
  }

  return null
}

/**
 * Maps clean school-domain paths (e.g. /campus) to logical /school/:schoolId/campus paths
 * for active-link matching and SEO metadata lookups.
 */
export function resolveLogicalPathname(pathname = '/') {
  const domainSchool = getDomainSchoolId()
  if (!domainSchool) return pathname
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/media-vault') ||
    pathname.startsWith('/school/')
  ) {
    return pathname
  }
  const clean = pathname === '/' ? '' : pathname.startsWith('/') ? pathname : `/${pathname}`
  return `/school/${domainSchool}${clean}`
}
