import fs from 'fs/promises'
import path from 'path'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import SeoOverride from '@/models/SeoOverride'
import { isSafeUrl } from '@/lib/url-validation'
import { logAdminAction } from '@/lib/audit-log'

const SITE_TO_SCOPE = {
  dlfgroup: 'master',
  dlps: 'dlf-sahibabad',
  dlws: 'dlf-greater-noida',
}

const VALID_SITES = new Set(['dlfgroup', 'dlps', 'dlws'])
const PAGE_NODE_TYPES = new Set(['WebPage', 'CollectionPage', 'ContactPage'])

function normalizePath(rawPath) {
  const cleaned = String(rawPath || '').trim()
  if (!cleaned || cleaned === '/') return '/'
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`
  return withSlash.replace(/\/+$/, '') || '/'
}

async function readSeoAsset(siteKey, filename) {
  if (!VALID_SITES.has(siteKey)) return ''
  const allowed = new Set(['schema.json', 'sitemap.xml', 'robots.txt', 'llms.txt'])
  if (!allowed.has(filename)) return ''
  const filePath = path.join(process.cwd(), 'src', 'seo', siteKey, filename)
  try {
    return await fs.readFile(filePath, 'utf8')
  } catch {
    return ''
  }
}

function extractBaselinePages(schemaRaw) {
  if (!schemaRaw) return []
  try {
    const parsed = JSON.parse(schemaRaw)
    const pagesObj = parsed?.pages || {}
    return Object.entries(pagesObj)
      .map(([pagePath, entry]) => {
        const graph = Array.isArray(entry?.['@graph']) ? entry['@graph'] : []
        const node = graph.find((n) => PAGE_NODE_TYPES.has(n?.['@type'])) || {}
        return {
          path: normalizePath(pagePath),
          title: String(node?.name || '').trim(),
          description: String(node?.description || '').trim(),
          url: String(node?.url || '').trim(),
        }
      })
      .sort((a, b) => a.path.localeCompare(b.path))
  } catch {
    return []
  }
}

function countSitemapUrls(xml) {
  if (!xml) return 0
  const matches = xml.match(/<loc>/gi)
  return matches ? matches.length : 0
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const siteKey = String(searchParams.get('siteKey') || 'dlfgroup').toLowerCase()
  if (!VALID_SITES.has(siteKey)) {
    return NextResponse.json({ error: 'Invalid siteKey.' }, { status: 400 })
  }

  const requiredScope = SITE_TO_SCOPE[siteKey]
  const { errorResponse } = await requireAdminUser({ requiredScope })
  if (errorResponse) return errorResponse

  try {
    await connectToDatabase()
    const [overrides, schemaRaw, sitemapXml, robotsTxt, llmsTxt] = await Promise.all([
      SeoOverride.find({ siteKey }).sort({ path: 1 }).lean(),
      readSeoAsset(siteKey, 'schema.json'),
      readSeoAsset(siteKey, 'sitemap.xml'),
      readSeoAsset(siteKey, 'robots.txt'),
      readSeoAsset(siteKey, 'llms.txt'),
    ])

    return NextResponse.json({
      siteKey,
      pages: extractBaselinePages(schemaRaw),
      overrides: overrides.map((o) => ({
        id: o._id.toString(),
        siteKey: o.siteKey,
        path: o.path,
        metaTitle: o.metaTitle || '',
        metaDescription: o.metaDescription || '',
        metaKeywords: o.metaKeywords || '',
        ogImage: o.ogImage || '',
        noIndex: Boolean(o.noIndex),
        updatedBy: o.updatedBy || 'admin',
        updatedAt: o.updatedAt,
      })),
      assets: {
        sitemapXml,
        sitemapUrlCount: countSitemapUrls(sitemapXml),
        robotsTxt,
        llmsTxt,
      },
    })
  } catch (error) {
    console.error('GET /api/admin/seo-overrides error:', error)
    return NextResponse.json({ error: 'Failed to load SEO configuration.' }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    const body = await request.json()
    const siteKey = String(body?.siteKey || '').toLowerCase()
    if (!VALID_SITES.has(siteKey)) {
      return NextResponse.json({ error: 'Invalid siteKey.' }, { status: 400 })
    }

    const requiredScope = SITE_TO_SCOPE[siteKey]
    const { user, errorResponse } = await requireAdminUser({ requiredScope })
    if (errorResponse) return errorResponse

    const pagePath = normalizePath(body?.path)
    const ogImage = String(body?.ogImage || '').trim()
    if (ogImage && !isSafeUrl(ogImage)) {
      return NextResponse.json(
        { error: 'OG Image URL must be a safe http://, https://, or relative / path.' },
        { status: 400 }
      )
    }

    const update = {
      siteKey,
      path: pagePath,
      metaTitle: String(body?.metaTitle || '').trim().slice(0, 180),
      metaDescription: String(body?.metaDescription || '').trim().slice(0, 400),
      metaKeywords: String(body?.metaKeywords || '').trim().slice(0, 400),
      ogImage,
      noIndex: Boolean(body?.noIndex),
      updatedBy: user.email || 'admin',
    }

    await connectToDatabase()
    const saved = await SeoOverride.findOneAndUpdate(
      { siteKey, path: pagePath },
      { $set: update },
      { upsert: true, new: true, runValidators: true }
    ).lean()

    try {
      revalidatePath('/', 'layout')
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'update',
      resourceType: 'seo',
      resourceId: `${siteKey}:${pagePath}`,
      scope: requiredScope,
      summary: `Updated SEO override for ${siteKey} ${pagePath}`,
    })

    return NextResponse.json({
      success: true,
      override: {
        id: saved._id.toString(),
        siteKey: saved.siteKey,
        path: saved.path,
        metaTitle: saved.metaTitle || '',
        metaDescription: saved.metaDescription || '',
        metaKeywords: saved.metaKeywords || '',
        ogImage: saved.ogImage || '',
        noIndex: Boolean(saved.noIndex),
        updatedBy: saved.updatedBy,
        updatedAt: saved.updatedAt,
      },
    })
  } catch (error) {
    console.error('PUT /api/admin/seo-overrides error:', error)
    return NextResponse.json({ error: 'Failed to save SEO override.' }, { status: 500 })
  }
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url)
  const siteKey = String(searchParams.get('siteKey') || '').toLowerCase()
  const rawPath = searchParams.get('path')
  if (!VALID_SITES.has(siteKey) || !rawPath) {
    return NextResponse.json({ error: 'siteKey and path are required.' }, { status: 400 })
  }

  const requiredScope = SITE_TO_SCOPE[siteKey]
  const { user, errorResponse } = await requireAdminUser({ requiredScope })
  if (errorResponse) return errorResponse

  const pagePath = normalizePath(rawPath)

  try {
    await connectToDatabase()
    await SeoOverride.deleteOne({ siteKey, path: pagePath })

    try {
      revalidatePath('/', 'layout')
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'reset',
      resourceType: 'seo',
      resourceId: `${siteKey}:${pagePath}`,
      scope: requiredScope,
      summary: `Reset SEO override to baseline for ${siteKey} ${pagePath}`,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/admin/seo-overrides error:', error)
    return NextResponse.json({ error: 'Failed to reset SEO override.' }, { status: 500 })
  }
}
