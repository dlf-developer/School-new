import { getActivePortal } from '../utils/portalDomain'

const PORTAL_TO_SITE = {
  master: 'dlfgroup',
  'dlf-sahibabad': 'dlps',
  'dlf-greater-noida': 'dlws',
}

export const SITE_DEFAULTS = {
  dlfgroup: {
    origin: 'https://dlfoundation.co.in',
    siteName: 'Darbari Lal Foundation | DLF Schools',
    shortBrand: 'DLF Schools',
    title: 'DLF Schools | Darbari Lal Foundation',
    description:
      'Darbari Lal Foundation runs DLF Public School, Sahibabad and DLF World School, Greater Noida. 30+ years of learning excellence. Admissions Open 2026-27.',
    icon: '/media/images/dlf-crest.webp',
    ogImage: '/media/images/dlf-crest.webp',
    brandRegex: /\b(dlf|darbari\s+lal)\b/i,
  },
  dlps: {
    origin: 'https://www.dlps.co.in',
    siteName: 'DLF Public School, Sahibabad',
    shortBrand: 'DLF Public School',
    title: 'DLF Public School, Ghaziabad | Redefining Education',
    description:
      'DLF Public School, among the best schools in Ghaziabad, offers a CBSE curriculum and Cambridge Pathway from Pre-Nursery to Class XII. Admissions Open 2026-27.',
    icon: '/media/images/dlf-crest.webp',
    ogImage: '/media/images/dlf-crest.webp',
    brandRegex: /\b(dlf\s+public|dlps)\b/i,
  },
  dlws: {
    origin: 'https://www.dlws.edu.in',
    siteName: 'DLF World School, Greater Noida',
    shortBrand: 'DLF World School',
    title: 'DLF World School, Greater Noida | Best CBSE School',
    description:
      'DLF World School (DLWS), Sector Zeta-1, Greater Noida — a CBSE-affiliated school from Pre-KG to Class XII fostering curiosity, character, and future readiness.',
    icon: '/media/dlws-logo.webp',
    ogImage: '/media/dlws-logo.webp',
    brandRegex: /\b(dlf\s+world|dlws)\b/i,
  },
}

const SCHEMA_LOADERS = {
  dlfgroup: () => import('./dlfgroup/schema.json'),
  dlps: () => import('./dlps/schema.json'),
  dlws: () => import('./dlws/schema.json'),
}

const schemaCache = {}

export function getSeoSiteKey(
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
  search = typeof window !== 'undefined' ? window.location.search : ''
) {
  if (import.meta.env.DEV && search) {
    const siteParam = new URLSearchParams(search).get('site')
    if (siteParam && SITE_DEFAULTS[siteParam]) return siteParam
  }
  const activePortal = getActivePortal(hostname)
  return PORTAL_TO_SITE[activePortal] || 'dlfgroup'
}

export function getSiteKeyFromPathname(
  pathname = '/',
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
  search = typeof window !== 'undefined' ? window.location.search : ''
) {
  const match = String(pathname || '/').match(/^\/school\/([^/]+)(\/|$)/)
  if (match && PORTAL_TO_SITE[match[1]]) {
    return PORTAL_TO_SITE[match[1]]
  }
  return getSeoSiteKey(hostname, search)
}

export function toSchemaPublicPath(pathname = '/') {
  const raw = String(pathname || '/')
  const stripped = raw.replace(/^\/school\/(dlf-sahibabad|dlf-greater-noida)(?=\/|$)/, '') || '/'
  return stripped !== '/' ? stripped.replace(/\/+$/, '') || '/' : '/'
}

export function loadSiteSchema(siteKey) {
  const key = SCHEMA_LOADERS[siteKey] ? siteKey : 'dlfgroup'
  if (!schemaCache[key]) {
    schemaCache[key] = SCHEMA_LOADERS[key]()
      .then((mod) => mod.default || mod)
      .catch(() => null)
  }
  return schemaCache[key]
}

export function getPageSchemasFromData(schema, pathname) {
  if (!schema || Array.isArray(schema)) return []
  const raw = String(pathname || '/')
  if (raw.startsWith('/admin') || raw.startsWith('/media-vault')) return []
  const cleanPath = toSchemaPublicPath(raw)
  return [schema.site, schema.pages?.[cleanPath]].filter(Boolean)
}

const PAGE_NODE_TYPES = new Set(['WebPage', 'CollectionPage', 'ContactPage'])

export function getPageNodeFromData(schema, pathname) {
  const cleanPath = toSchemaPublicPath(pathname)
  const graph = schema?.pages?.[cleanPath]?.['@graph']
  if (!Array.isArray(graph)) return null
  return graph.find((node) => PAGE_NODE_TYPES.has(node?.['@type'])) || null
}
