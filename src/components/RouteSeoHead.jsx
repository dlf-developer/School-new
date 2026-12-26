import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { resolveRouteMetadata } from '../data/seoMetadata'
import { getKnowledgeCentreTopicMeta } from '../data/schools/knowledgeCentreRegistry'
import { resolveLogicalPathname } from '../utils/portalDomain'
import {
  SITE_DEFAULTS,
  getPageNodeFromData,
  getPageSchemasFromData,
  getSiteKeyFromPathname,
  loadSiteSchema,
  toSchemaPublicPath,
} from '../seo'

const SCHEMA_ATTR = 'data-dlf-seo-schema'

function setOrCreateMetaTag(attrName, attrValue, content) {
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!content) {
    if (tag) tag.remove()
    return
  }
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attrName, attrValue)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setCanonicalLink(href) {
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    if (link) link.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

function setFavicon(iconHref) {
  if (!iconHref) return
  let icon = document.head.querySelector('link[rel="icon"]')
  if (icon && icon.getAttribute('href') !== iconHref) {
    icon.setAttribute('href', iconHref)
  }
  let apple = document.head.querySelector('link[rel="apple-touch-icon"]')
  if (apple && apple.getAttribute('href') !== iconHref) {
    apple.setAttribute('href', iconHref)
  }
}

function clearSchemaScripts() {
  document.head.querySelectorAll(`script[${SCHEMA_ATTR}="true"]`).forEach((el) => el.remove())
}

function injectSchemaScripts(schemas) {
  clearSchemaScripts()
  schemas.forEach((schema) => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute(SCHEMA_ATTR, 'true')
    script.textContent = JSON.stringify(schema).replace(/</g, '\\u003c')
    document.head.appendChild(script)
  })
}

/**
 * Synchronizes document title, meta tags, canonical URL, Open Graph,
 * Twitter Cards, favicons, and per-domain JSON-LD schemas across
 * Master (dlfgroup), DLPS, and DLWS routes.
 */
export default function RouteSeoHead() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    let cancelled = false
    const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/media-vault')
    const siteKey = getSiteKeyFromPathname(pathname, window.location.hostname, search)
    const defaults = SITE_DEFAULTS[siteKey] || SITE_DEFAULTS.dlfgroup

    setFavicon(defaults.icon)

    if (isAdminRoute) {
      clearSchemaScripts()
      document.title = 'Admin Panel | DLF Schools'
      setOrCreateMetaTag('name', 'robots', 'noindex, nofollow')
      setOrCreateMetaTag('name', 'description', '')
      setOrCreateMetaTag('name', 'keywords', '')
      setCanonicalLink('')
      setOrCreateMetaTag('property', 'og:type', '')
      setOrCreateMetaTag('property', 'og:locale', '')
      setOrCreateMetaTag('property', 'og:site_name', '')
      setOrCreateMetaTag('property', 'og:url', '')
      setOrCreateMetaTag('property', 'og:title', '')
      setOrCreateMetaTag('property', 'og:description', '')
      setOrCreateMetaTag('property', 'og:image', '')
      setOrCreateMetaTag('name', 'twitter:card', '')
      setOrCreateMetaTag('name', 'twitter:title', '')
      setOrCreateMetaTag('name', 'twitter:description', '')
      setOrCreateMetaTag('name', 'twitter:image', '')
      return
    }

    const logicalPath = resolveLogicalPathname(pathname)
    const publicPath = toSchemaPublicPath(pathname)
    const kcMeta = getKnowledgeCentreTopicMeta(logicalPath)
    const meta = resolveRouteMetadata(logicalPath, kcMeta)

    const fallbackCanonical = `${defaults.origin}${publicPath === '/' ? '/' : publicPath}`
    const ogImageUrl = `${defaults.origin}${defaults.ogImage}`

    const applyHead = (title, description, keywords, canonicalUrl) => {
      document.title = title
      setOrCreateMetaTag('name', 'robots', 'index, follow')
      setOrCreateMetaTag('name', 'description', description)
      setOrCreateMetaTag('name', 'keywords', keywords || '')
      setCanonicalLink(canonicalUrl)
      setOrCreateMetaTag('property', 'og:type', 'website')
      setOrCreateMetaTag('property', 'og:locale', 'en_IN')
      setOrCreateMetaTag('property', 'og:site_name', defaults.siteName)
      setOrCreateMetaTag('property', 'og:url', canonicalUrl)
      setOrCreateMetaTag('property', 'og:title', title)
      setOrCreateMetaTag('property', 'og:description', description)
      setOrCreateMetaTag('property', 'og:image', ogImageUrl)
      setOrCreateMetaTag('name', 'twitter:card', 'summary_large_image')
      setOrCreateMetaTag('name', 'twitter:title', title)
      setOrCreateMetaTag('name', 'twitter:description', description)
      setOrCreateMetaTag('name', 'twitter:image', ogImageUrl)
    }

    // Immediate sync with route registry / domain defaults
    applyHead(
      meta?.title || defaults.title,
      meta?.description || defaults.description,
      meta?.keywords || '',
      fallbackCanonical
    )

    // Lazy-load domain-scoped JSON-LD schema and refine canonical/fallback metadata
    loadSiteSchema(siteKey).then((schema) => {
      if (cancelled || !schema) return
      const pageNode = getPageNodeFromData(schema, pathname)
      const canonicalUrl = pageNode?.url || fallbackCanonical

      if (!meta && pageNode) {
        const rawTitle = pageNode.name?.trim()
        const resolvedTitle = rawTitle
          ? defaults.brandRegex.test(rawTitle)
            ? rawTitle
            : `${rawTitle} | ${defaults.shortBrand}`
          : defaults.title
        const rawDesc = pageNode.description?.trim()
        const resolvedDesc = rawDesc && rawDesc.length >= 40 ? rawDesc : defaults.description
        applyHead(resolvedTitle, resolvedDesc, '', canonicalUrl)
      } else {
        setCanonicalLink(canonicalUrl)
        setOrCreateMetaTag('property', 'og:url', canonicalUrl)
      }

      const schemas = getPageSchemasFromData(schema, pathname)
      injectSchemaScripts(schemas)
    })

    return () => {
      cancelled = true
    }
  }, [pathname, search])

  return null
}
