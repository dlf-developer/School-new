import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveRouteMetadata } from '../src/data/seoMetadata.js'
import { getKnowledgeCentreTopicMeta } from '../src/data/schools/knowledgeCentreRegistry.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')

const SITES = {
  dlfgroup: {
    schoolId: null,
    origin: 'https://dlfoundation.co.in',
    siteName: 'Darbari Lal Foundation | DLF Schools',
    shortBrand: 'DLF Schools',
    title: 'DLF Schools | Darbari Lal Foundation, Delhi-NCR',
    description:
      'Darbari Lal Foundation runs DLF Public School, Sahibabad and DLF World School, Greater Noida. 30+ years of learning excellence. Admissions Open 2026-27.',
    icon: '/media/images/dlf-crest.webp',
    ogImage: '/media/images/dlf-crest.webp',
    brandRegex: /\b(dlf|darbari\s+lal)\b/i,
  },
  dlps: {
    schoolId: 'dlf-sahibabad',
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
    schoolId: 'dlf-greater-noida',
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

const PAGE_NODE_TYPES = new Set(['WebPage', 'CollectionPage', 'ContactPage'])

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

function getLogicalPath(site, publicPath) {
  if (!site.schoolId) return publicPath
  if (publicPath === '/') return `/school/${site.schoolId}`
  return `/school/${site.schoolId}${publicPath}`
}

function getPageNode(pageSchema) {
  const graph = pageSchema?.['@graph']
  if (!Array.isArray(graph)) return null
  return graph.find((node) => PAGE_NODE_TYPES.has(node?.['@type'])) || null
}

function buildHtml(template, { title, description, keywords, canonical, site, schemas }) {
  const ogImage = `${site.origin}${site.ogImage}`
  const iconType = site.icon.endsWith('.webp') ? 'image/webp' : 'image/png'

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  ]

  if (keywords) {
    tags.push(`<meta name="keywords" content="${escapeHtml(keywords)}" />`)
  }

  tags.push('<meta name="robots" content="index, follow" />')

  if (canonical) {
    tags.push(`<link rel="canonical" href="${escapeHtml(canonical)}" />`)
  }

  tags.push(
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:site_name" content="${escapeHtml(site.siteName)}" />`,
    canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}" />` : '',
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    `<link rel="icon" type="${iconType}" href="${escapeHtml(site.icon)}" />`,
    `<link rel="apple-touch-icon" href="${escapeHtml(site.icon)}" />`
  )

  schemas.forEach((schema) => {
    tags.push(
      `<script type="application/ld+json" data-dlf-seo-schema="true">${escapeJsonLd(schema)}</script>`
    )
  })

  const injection = tags.filter(Boolean).join('\n    ')

  // Strip the static title, description, and icon links from dist/index.html before injecting route tags
  const stripped = template
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name="description"[^>]*\/?>\s*/i, '')
    .replace(/<!--\s*Favicon:[\s\S]*?-->\s*/i, '')
    .replace(/<link\s+rel="icon"[^>]*\/?>\s*/i, '')
    .replace(/<link\s+rel="apple-touch-icon"[^>]*\/?>\s*/i, '')

  return stripped.replace(
    /<meta\s+name="viewport"[^>]*\/?>/i,
    (match) => `${match}\n    ${injection}`
  )
}

function writeFileEnsureDir(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, contents, 'utf8')
}

function main() {
  const indexPath = path.join(DIST, 'index.html')
  if (!fs.existsSync(indexPath)) {
    throw new Error('dist/index.html not found. Run vite build first.')
  }
  const template = fs.readFileSync(indexPath, 'utf8')
  let totalRoutes = 0

  for (const [siteKey, site] of Object.entries(SITES)) {
    const schemaPath = path.join(ROOT, 'src', 'seo', siteKey, 'schema.json')
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'))
    const htmlOutRoot = path.join(DIST, 'seo', siteKey, 'html')

    // Clean stale output before generating
    fs.rmSync(htmlOutRoot, { recursive: true, force: true })

    // Domain-specific fallback HTML shell (no route-specific canonical)
    const fallbackHtml = buildHtml(template, {
      title: site.title,
      description: site.description,
      keywords: '',
      canonical: '',
      site,
      schemas: schema.site ? [schema.site] : [],
    })
    writeFileEnsureDir(path.join(htmlOutRoot, '__fallback.html'), fallbackHtml)

    const pages = Object.entries(schema.pages || {})
    for (const [publicPath, pageSchema] of pages) {
      const logicalPath = getLogicalPath(site, publicPath)
      const kcMeta = getKnowledgeCentreTopicMeta(logicalPath)
      const routeMeta = resolveRouteMetadata(logicalPath, kcMeta)
      const pageNode = getPageNode(pageSchema)

      const rawTitle = routeMeta?.title || pageNode?.name?.trim()
      const title = rawTitle
        ? routeMeta?.title || site.brandRegex.test(rawTitle)
          ? rawTitle
          : `${rawTitle} | ${site.shortBrand}`
        : site.title

      const rawDesc = routeMeta?.description || pageNode?.description?.trim()
      const description =
        routeMeta?.description || (rawDesc && rawDesc.length >= 40 ? rawDesc : site.description)
      const keywords = routeMeta?.keywords || ''
      const canonical = pageNode?.url || `${site.origin}${publicPath === '/' ? '/' : publicPath}`

      const html = buildHtml(template, {
        title,
        description,
        keywords,
        canonical,
        site,
        schemas: [schema.site, pageSchema].filter(Boolean),
      })

      const targetFile =
        publicPath === '/'
          ? path.join(htmlOutRoot, 'index.html')
          : path.join(htmlOutRoot, publicPath.replace(/^\/+/, ''), 'index.html')
      writeFileEnsureDir(targetFile, html)
      totalRoutes += 1
    }

    console.log(`[prerender-seo-html] ${siteKey}: ${pages.length} route HTML files + fallback`)
  }

  console.log(`[prerender-seo-html] Done. Generated ${totalRoutes} pre-JS SEO HTML files.`)
}

main()
