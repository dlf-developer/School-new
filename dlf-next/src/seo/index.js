// Per-site SEO files (sitemap.xml, robots.txt, llms.txt, schema.json).
// Each site keeps its own copy in src/seo/<site>/ and the right one is
// served based on the request's domain.
//
// The .txt and .xml files are bundled as plain strings (see the
// asset/source rule in next.config.mjs), so they are part of the build
// and do not need to exist on the server's disk at runtime.

import { getActivePortal } from '@/utils/portalDomain'

import dlfgroupSitemap from './dlfgroup/sitemap.xml'
import dlfgroupRobots from './dlfgroup/robots.txt'
import dlfgroupLlms from './dlfgroup/llms.txt'
import dlfgroupSchema from './dlfgroup/schema.json'

import dlpsSitemap from './dlps/sitemap.xml'
import dlpsRobots from './dlps/robots.txt'
import dlpsLlms from './dlps/llms.txt'
import dlpsSchema from './dlps/schema.json'

import dlwsSitemap from './dlws/sitemap.xml'
import dlwsRobots from './dlws/robots.txt'
import dlwsLlms from './dlws/llms.txt'
import dlwsSchema from './dlws/schema.json'

export const SEO_SITES = {
  dlfgroup: {
    sitemap: dlfgroupSitemap,
    robots: dlfgroupRobots,
    llms: dlfgroupLlms,
    schema: dlfgroupSchema,
  },
  dlps: { sitemap: dlpsSitemap, robots: dlpsRobots, llms: dlpsLlms, schema: dlpsSchema },
  dlws: { sitemap: dlwsSitemap, robots: dlwsRobots, llms: dlwsLlms, schema: dlwsSchema },
}

const PORTAL_TO_SITE = {
  master: 'dlfgroup',
  'dlf-sahibabad': 'dlps',
  'dlf-greater-noida': 'dlws',
}

// Picks the site for a request host. Unknown hosts (localhost, server IP)
// fall back to the group site. Outside production, ?site=dlps|dlws|dlfgroup
// can be used to preview another site's files locally.
export function getSeoSiteKey(host, siteParam) {
  if (process.env.NODE_ENV !== 'production' && siteParam && SEO_SITES[siteParam]) {
    return siteParam
  }
  return PORTAL_TO_SITE[getActivePortal(host || '')] || 'dlfgroup'
}

export function getSeoSite(host, siteParam) {
  return SEO_SITES[getSeoSiteKey(host, siteParam)]
}

// JSON-LD blocks for one page: the site-wide schema plus that page's own schema.
// schema.json shape: { "site": {...} | null, "pages": { "/path": {...} } }
export function getPageSchemas(host, pathname) {
  // No path means middleware skipped the request (admin pages): add no schema there.
  if (!pathname || pathname.startsWith('/admin')) return []
  const schema = getSeoSite(host)?.schema
  if (!schema || Array.isArray(schema)) return []
  const path = pathname && pathname !== '/' ? pathname.replace(/\/+$/, '') : '/'
  return [schema.site, schema.pages?.[path]].filter(Boolean)
}

export function seoFileResponse(request, field, contentType) {
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase()
  const siteParam = request.nextUrl.searchParams.get('site')
  const body = getSeoSite(host, siteParam)[field]
  return new Response(body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
      Vary: 'Host',
    },
  })
}
