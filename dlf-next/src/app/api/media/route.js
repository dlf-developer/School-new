import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import MediaAsset from '@/models/MediaAsset'
import GlobalSection from '@/models/GlobalSection'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const scope = searchParams.get('scope')
    const q = searchParams.get('q')?.trim()
    const type = searchParams.get('type')

    await connectToDatabase()

    const query = {}
    if (scope && scope !== 'all') {
      query.scope = { $in: [scope, 'all'] }
    }
    if (type === 'image') {
      query.mimeType = { $regex: '^image/', $options: 'i' }
    } else if (type === 'pdf') {
      query.mimeType = 'application/pdf'
    }
    if (q) {
      query.$or = [
        { filename: { $regex: q, $options: 'i' } },
        { altText: { $regex: q, $options: 'i' } },
        { slotKey: { $regex: q, $options: 'i' } },
      ]
    }

    const assets = await MediaAsset.find(query).sort({ createdAt: -1 }).lean()

    // Merge any legacy GlobalSection('imageLibrary') items not yet in MediaAsset
    const existingUrls = new Set(assets.map((a) => a.url))
    const libDoc = await GlobalSection.findOne({ key: 'imageLibrary' }).lean()
    const legacyItems = Array.isArray(libDoc?.data) ? libDoc.data : []
    const mergedLegacy = legacyItems
      .filter((item) => item?.url && !existingUrls.has(item.url))
      .map((item) => ({
        id: item.id || item.url,
        filename: item.name || item.url.split('/').pop(),
        url: item.url,
        mimeType: 'image/webp',
        sizeBytes: 0,
        scope: item.scope || 'all',
        slotKey: '',
        altText: item.name || '',
        legacy: true,
        createdAt: item.createdAt || null,
      }))

    return NextResponse.json({
      success: true,
      assets: [
        ...assets.map((a) => ({
          id: a.assetId,
          _id: a._id.toString(),
          filename: a.filename,
          url: a.url,
          mimeType: a.mimeType,
          sizeBytes: a.sizeBytes,
          scope: a.scope,
          slotKey: a.slotKey,
          altText: a.altText,
          createdAt: a.createdAt,
        })),
        ...mergedLegacy,
      ],
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch media assets.' }, { status: 500 })
  }
}
