import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import MediaAsset from '@/models/MediaAsset'
import GlobalSection from '@/models/GlobalSection'

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  'name-asc': { filename: 1 },
  'name-desc': { filename: -1 },
  'size-desc': { sizeBytes: -1 },
  'size-asc': { sizeBytes: 1 },
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const scope = searchParams.get('scope')
    const source = searchParams.get('source') || 'all'
    const q = searchParams.get('q')?.trim()
    const type = searchParams.get('type') || 'all'
    const folder = searchParams.get('folder')?.trim()
    const sortKey = SORT_MAP[searchParams.get('sort')] ? searchParams.get('sort') : 'newest'
    const limitParam = parseInt(searchParams.get('limit') || '60', 10)
    const pageParam = parseInt(searchParams.get('page') || '1', 10)
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 500) : 60
    const page = Number.isFinite(pageParam) ? Math.max(pageParam, 1) : 1

    await connectToDatabase()

    // Scope + folder + search query (shared for counts)
    const sharedQuery = {}
    if (scope && scope !== 'all') {
      sharedQuery.scope = { $in: [scope, 'all'] }
    }
    if (folder && folder !== 'all') {
      const safeFolder = escapeRegex(folder)
      sharedQuery.slotKey = { $regex: `^${safeFolder}(/|$)`, $options: 'i' }
    }
    if (q) {
      const safeQ = escapeRegex(q)
      sharedQuery.$or = [
        { filename: { $regex: safeQ, $options: 'i' } },
        { altText: { $regex: safeQ, $options: 'i' } },
        { slotKey: { $regex: safeQ, $options: 'i' } },
        { url: { $regex: safeQ, $options: 'i' } },
      ]
    }

    const baseQuery = { ...sharedQuery }
    if (source && source !== 'all' && ['dlf-media', 'production', 'dev'].includes(source)) {
      baseQuery.source = source
    }

    const typeFilter = {}
    if (type === 'image') {
      typeFilter.$or = [
        { mediaType: 'image' },
        { mimeType: { $regex: '^image/', $options: 'i' } },
      ]
    } else if (type === 'video') {
      typeFilter.$or = [
        { mediaType: 'video' },
        { mimeType: { $regex: '^video/', $options: 'i' } },
      ]
    } else if (type === 'pdf') {
      typeFilter.$or = [
        { mediaType: 'pdf' },
        { mimeType: 'application/pdf' },
      ]
    }

    const finalQuery =
      typeFilter.$or && baseQuery.$or
        ? { $and: [baseQuery, typeFilter] }
        : { ...baseQuery, ...typeFilter }

    const [
      total,
      allCount,
      imageCount,
      videoCount,
      pdfCount,
      dlfMediaCount,
      productionCount,
      devCount,
      rawFolders,
      assets,
    ] = await Promise.all([
      MediaAsset.countDocuments(finalQuery),
      MediaAsset.countDocuments(baseQuery),
      MediaAsset.countDocuments({ ...baseQuery, mimeType: { $regex: '^image/', $options: 'i' } }),
      MediaAsset.countDocuments({ ...baseQuery, mimeType: { $regex: '^video/', $options: 'i' } }),
      MediaAsset.countDocuments({ ...baseQuery, mimeType: 'application/pdf' }),
      MediaAsset.countDocuments({ source: 'dlf-media' }),
      MediaAsset.countDocuments({ source: 'production' }),
      MediaAsset.countDocuments({ source: 'dev' }),
      MediaAsset.distinct(
        'slotKey',
        scope && scope !== 'all' ? { scope: { $in: [scope, 'all'] } } : {}
      ),
      MediaAsset.find(finalQuery)
        .sort(SORT_MAP[sortKey])
        .collation({ locale: 'en', strength: 2 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ])

    // Merge legacy GlobalSection('imageLibrary') items only on page 1 when unfiltered by source
    let mergedLegacy = []
    if (
      page === 1 &&
      source === 'all' &&
      type !== 'video' &&
      type !== 'pdf' &&
      (!folder || folder === 'all')
    ) {
      const existingUrls = new Set(assets.map((a) => a.url))
      const libDoc = await GlobalSection.findOne({ key: 'imageLibrary' }).lean()
      const legacyItems = Array.isArray(libDoc?.data) ? libDoc.data : []
      const qLower = (q || '').toLowerCase()
      mergedLegacy = legacyItems
        .filter((item) => {
          if (!item?.url || existingUrls.has(item.url)) return false
          if (scope && scope !== 'all' && item.scope && item.scope !== 'all' && item.scope !== scope) {
            return false
          }
          if (qLower) {
            const hay = `${item.name || ''} ${item.url || ''}`.toLowerCase()
            if (!hay.includes(qLower)) return false
          }
          return true
        })
        .map((item) => ({
          id: item.id || item.url,
          filename: item.name || item.url.split('/').pop(),
          url: item.url,
          mimeType: 'image/webp',
          mediaType: 'image',
          source: 'dlf-media',
          sizeBytes: 0,
          scope: item.scope || 'all',
          slotKey: 'legacy',
          altText: item.name || '',
          legacy: true,
          createdAt: item.createdAt || null,
        }))
    }

    const mappedAssets = [
      ...assets.map((a) => {
        const mime = (a.mimeType || '').toLowerCase()
        const resolvedMediaType =
          a.mediaType ||
          (mime.startsWith('video/') ? 'video' : mime === 'application/pdf' ? 'pdf' : 'image')
        const resolvedSource =
          a.source || (a.createdBy === 'dlf-media-sync' ? 'dlf-media' : 'production')
        return {
          id: a.assetId,
          _id: a._id.toString(),
          filename: a.filename,
          url: a.url,
          mimeType: a.mimeType,
          mediaType: resolvedMediaType,
          source: resolvedSource,
          sizeBytes: a.sizeBytes || 0,
          scope: a.scope || 'all',
          slotKey: a.slotKey || 'root',
          altText: a.altText || '',
          createdAt: a.createdAt,
        }
      }),
      ...mergedLegacy,
    ]

    const folders = rawFolders
      .filter((f) => typeof f === 'string' && f.trim())
      .sort((a, b) => a.localeCompare(b))

    return NextResponse.json({
      success: true,
      assets: mappedAssets,
      counts: {
        all: allCount,
        image: imageCount,
        video: videoCount,
        pdf: pdfCount,
      },
      sourceCounts: {
        all: dlfMediaCount + productionCount + devCount,
        'dlf-media': dlfMediaCount,
        production: productionCount,
        dev: devCount,
      },
      folders,
      pagination: {
        page,
        limit,
        total,
        hasMore: page * limit < total,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch media assets.' }, { status: 500 })
  }
}
