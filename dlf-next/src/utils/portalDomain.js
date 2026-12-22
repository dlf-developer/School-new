export const SCHOOL_HOST_MAP = {
  'dlps.co.in': 'dlf-sahibabad',
  'www.dlps.co.in': 'dlf-sahibabad',
  'dlws.edu.in': 'dlf-greater-noida',
  'www.dlws.edu.in': 'dlf-greater-noida',
}

export const MASTER_HOSTS = new Set([
  'dlfoundation.co.in',
  'www.dlfoundation.co.in',
])

export const MASTER_ORIGIN = 'https://dlfoundation.co.in'

export const LIVE_SCHOOL_ORIGINS = {
  'dlf-sahibabad': 'https://dlps.co.in',
  'dlf-greater-noida': 'https://dlws.edu.in',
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

export const SCHOOL_CLEAN_ROUTE_PREFIXES = [
  '/campus',
  '/leadership',
  '/principal-desk',
  '/admissions',
  '/curriculum',
  '/academic-results',
  '/holistic-learning',
  '/virtual-tour',
  '/winning-school',
  '/editorials',
  '/blogs',
  '/knowledge-centre',
  '/disclosures',
  '/useful-links',
  '/contact',
  '/counselling',
  '/about-us/our-campus',
]

function normalizeSubPath(subPath = '') {
  if (!subPath) return ''
  return subPath.startsWith('/') ? subPath : `/${subPath}`
}

export function getDomainSchoolId(
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
) {
  const host = String(hostname || '').split(':')[0].toLowerCase()
  return SCHOOL_HOST_MAP[host] || null
}

export function getActivePortal(
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
) {
  const host = String(hostname || '').split(':')[0].toLowerCase()
  if (SCHOOL_HOST_MAP[host]) return SCHOOL_HOST_MAP[host]
  if (MASTER_HOSTS.has(host)) return 'master'
  return null
}

export function schoolPath(schoolId, subPath = '') {
  const normalizedSub = normalizeSubPath(subPath)
  const domainSchool = getDomainSchoolId()
  if (domainSchool && domainSchool === schoolId) {
    return normalizedSub || '/'
  }
  return `/school/${schoolId}${normalizedSub}`
}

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

  const schoolMatch = cleanPath.match(/^\/school\/([^/]+)(\/.*)?$/)
  if (schoolMatch && LIVE_SCHOOL_ORIGINS[schoolMatch[1]]) {
    const targetSchool = schoolMatch[1]
    const sub = schoolMatch[2] || '/'
    if (activePortal !== targetSchool) {
      return `${LIVE_SCHOOL_ORIGINS[targetSchool]}${sub}${search}${hash}`
    }
    return `${sub}${search}${hash}`
  }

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

  if (MASTER_ONLY_EXACT_PATHS.has(cleanPath) || cleanPath.startsWith('/pedagogy/')) {
    return `${MASTER_ORIGIN}${cleanPath}${search}${hash}`
  }

  return null
}

export function isSchoolCleanPath(pathname = '/') {
  if (pathname === '/') return true
  return SCHOOL_CLEAN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}
