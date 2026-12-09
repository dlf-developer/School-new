import { dlpsKnowledgeCentrePages } from './dlps/knowledgeCentreData.js'
import { dlwsKnowledgeCentrePages } from './dlws/knowledgeCentreData.js'

export function getKnowledgeCentrePages(schoolId) {
  if (schoolId === 'dlf-greater-noida') {
    return dlwsKnowledgeCentrePages
  }
  if (schoolId === 'dlf-sahibabad') {
    return dlpsKnowledgeCentrePages
  }
  return []
}

export function getKnowledgeCentrePage(schoolId, topicSlug) {
  const pages = getKnowledgeCentrePages(schoolId)
  if (!pages.length) return null
  if (!topicSlug) return pages[0]
  return pages.find((page) => page.slug === topicSlug) || null
}

/**
 * Resolves route SEO metadata if the pathname matches a branch Knowledge Centre topic.
 */
export function getKnowledgeCentreTopicMeta(pathname) {
  const cleanPath = pathname.replace(/\/+$/, '')
  const match = cleanPath.match(/^\/school\/(dlf-sahibabad|dlf-greater-noida)\/knowledge-centre\/([^/]+)$/)
  if (!match) return null

  const [, schoolId, topicSlug] = match
  const page = getKnowledgeCentrePage(schoolId, topicSlug)
  if (!page) return null

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    keywords: `${page.menuLabel.toLowerCase()}, knowledge centre, ${
      schoolId === 'dlf-greater-noida' ? 'dlf world school greater noida' : 'dlf public school sahibabad'
    }`,
  }
}
