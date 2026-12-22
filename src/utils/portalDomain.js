export const SCHOOL_HOST_MAP = {
  'dlps.co.in': 'dlf-sahibabad',
  'www.dlps.co.in': 'dlf-sahibabad',
  'dlws.edu.in': 'dlf-greater-noida',
  'www.dlws.edu.in': 'dlf-greater-noida',
}

export const MASTER_ORIGIN = 'https://dlfoundation.co.in'

export const LIVE_SCHOOL_ORIGINS = {
  'dlf-sahibabad': 'https://dlps.co.in',
  'dlf-greater-noida': 'https://dlws.edu.in',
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
 * Builds an in-app school route path, omitting the /school/:schoolId prefix on that school's own domain.
 */
export function schoolPath(schoolId, subPath = '') {
  const normalizedSub = subPath
    ? subPath.startsWith('/')
      ? subPath
      : `/${subPath}`
    : ''
  const domainSchool = getDomainSchoolId()
  if (domainSchool && domainSchool === schoolId) {
    return normalizedSub || '/'
  }
  return `/school/${schoolId}${normalizedSub}`
}

/**
 * Resolves an external portal URL when switching portals away from a dedicated school domain.
 * Returns null when navigation should remain inside the active SPA origin.
 */
export function getCrossPortalHref(targetPortal, subPath = '') {
  const domainSchool = getDomainSchoolId()
  if (!domainSchool) return null

  const normalizedSub = subPath
    ? subPath.startsWith('/')
      ? subPath
      : `/${subPath}`
    : ''

  if (targetPortal === 'master') {
    return `${MASTER_ORIGIN}${normalizedSub || '/'}`
  }

  if (targetPortal !== domainSchool) {
    if (LIVE_SCHOOL_ORIGINS[targetPortal]) {
      return `${LIVE_SCHOOL_ORIGINS[targetPortal]}${normalizedSub || '/'}`
    }
    return `${MASTER_ORIGIN}/school/${targetPortal}${normalizedSub}`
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
