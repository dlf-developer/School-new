import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { resolveRouteMetadata } from '../data/seoMetadata'
import { getKnowledgeCentreTopicMeta } from '../data/schools/knowledgeCentreRegistry'
import { resolveLogicalPathname } from '../utils/portalDomain'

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

/**
 * Synchronizes document title and SEO meta tags across Master, DLPS & DLWS routes.
 * Restores baseline index.html defaults for unmapped routes (e.g. /admin).
 */
export default function RouteSeoHead() {
  const { pathname } = useLocation()
  const baselineRef = useRef(null)

  useEffect(() => {
    if (!baselineRef.current) {
      const descEl = document.head.querySelector('meta[name="description"]')
      baselineRef.current = {
        title: document.title,
        description: descEl ? descEl.getAttribute('content') || '' : '',
      }
    }

    const logicalPath = resolveLogicalPathname(pathname)
    const kcMeta = getKnowledgeCentreTopicMeta(logicalPath)
    const meta = resolveRouteMetadata(logicalPath, kcMeta)

    if (!meta) {
      document.title = baselineRef.current.title
      setOrCreateMetaTag('name', 'description', baselineRef.current.description)
      setOrCreateMetaTag('name', 'keywords', '')
      setOrCreateMetaTag('property', 'og:title', '')
      setOrCreateMetaTag('property', 'og:description', '')
      return
    }

    document.title = meta.title
    setOrCreateMetaTag('name', 'description', meta.description)
    setOrCreateMetaTag('name', 'keywords', meta.keywords || '')
    setOrCreateMetaTag('property', 'og:title', meta.title)
    setOrCreateMetaTag('property', 'og:description', meta.description)
  }, [pathname])

  return null
}
