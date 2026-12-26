import './globals.css'
import { Fira_Sans } from 'next/font/google'
import { headers } from 'next/headers'
import AppShell from '@/components/AppShell'
import { getPageSchemas, getSeoSite, getSeoSiteKey } from '@/seo'
import { connectToDatabase } from '@/lib/mongodb'
import SeoOverride from '@/models/SeoOverride'

const firaSans = Fira_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-fira-sans',
})

const SITE_DEFAULTS = {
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

const PAGE_NODE_TYPES = new Set(['WebPage', 'CollectionPage', 'ContactPage'])

function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

export async function generateMetadata() {
  const requestHeaders = await headers()
  const host = (requestHeaders.get('host') || '').split(':')[0].toLowerCase()
  const rawPath = requestHeaders.get('x-seo-path') || ''
  const path = normalizePath(rawPath)
  const siteKey = getSeoSiteKey(host)
  const defaults = SITE_DEFAULTS[siteKey] || SITE_DEFAULTS.dlfgroup

  if (!rawPath || path.startsWith('/admin')) {
    return {
      metadataBase: new URL(defaults.origin),
      title: defaults.title,
      description: defaults.description,
      icons: {
        icon: defaults.icon,
        apple: defaults.icon,
      },
    }
  }

  const schema = getSeoSite(host)?.schema
  const pageGraph = schema?.pages?.[path]?.['@graph']
  const pageNode = Array.isArray(pageGraph)
    ? pageGraph.find((node) => PAGE_NODE_TYPES.has(node?.['@type']))
    : null

  const rawTitle = pageNode?.name?.trim()
  const rawDesc = pageNode?.description?.trim()
  const baseDescription = rawDesc && rawDesc.length >= 40 ? rawDesc : defaults.description
  const canonicalUrl = pageNode?.url || `${defaults.origin}${path === '/' ? '/' : path}`

  // Layer optional MongoDB SEO override on top of coworker's bundled schema.json baseline
  let override = null
  try {
    await connectToDatabase()
    override = await SeoOverride.findOne({ siteKey, path }).lean()
  } catch {
    override = null
  }

  const title = override?.metaTitle?.trim() || (
    rawTitle
      ? defaults.brandRegex.test(rawTitle)
        ? rawTitle
        : `${rawTitle} | ${defaults.shortBrand}`
      : defaults.title
  )
  const description = override?.metaDescription?.trim() || baseDescription
  const rawOgImage = override?.ogImage?.trim() || defaults.ogImage
  const ogImageUrl = /^https?:\/\//i.test(rawOgImage)
    ? rawOgImage
    : `${defaults.origin}${rawOgImage.startsWith('/') ? rawOgImage : `/${rawOgImage}`}`
  const shouldNoIndex = Boolean(override?.noIndex)
  const keywords = override?.metaKeywords?.trim()

  return {
    metadataBase: new URL(defaults.origin),
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: defaults.siteName,
      url: canonicalUrl,
      title,
      description,
      images: [{ url: ogImageUrl, alt: defaults.siteName }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
    robots: {
      index: !shouldNoIndex,
      follow: !shouldNoIndex,
    },
    icons: {
      icon: defaults.icon,
      apple: defaults.icon,
    },
  }
}

export default async function RootLayout({ children }) {
  const requestHeaders = await headers()
  const host = (requestHeaders.get('host') || '').split(':')[0].toLowerCase()
  const schemas = getPageSchemas(host, requestHeaders.get('x-seo-path'))

  return (
    <html lang="en" className={`${firaSans.variable} scroll-smooth`}>
      <head>
        {schemas.map((schema, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
          />
        ))}
      </head>
      <body className="bg-brand-bg text-brand-charcoal font-sans antialiased overflow-x-hidden noise-overlay">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
