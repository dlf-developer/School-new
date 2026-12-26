import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import MediaAsset from '@/models/MediaAsset'
import GlobalSection from '@/models/GlobalSection'
import { saveBufferToUploads, isAllowedMimeType } from '@/lib/media-storage'
import { logAdminAction } from '@/lib/audit-log'

function parseBase64DataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl || '')
  if (!match) return null
  return {
    mimeType: match[1].toLowerCase(),
    buffer: Buffer.from(match[2], 'base64'),
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const contentType = request.headers.get('content-type') || ''
    let buffer
    let filename = 'upload'
    let mimeType = ''
    let scope = 'all'
    let altText = ''
    let slotKey = ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file')
      if (!file || typeof file === 'string') {
        return NextResponse.json({ error: 'File field is required.' }, { status: 400 })
      }
      filename = file.name || 'upload'
      mimeType = file.type || ''
      scope = String(formData.get('scope') || 'all')
      altText = String(formData.get('altText') || '')
      slotKey = String(formData.get('slotKey') || '')
      const arrayBuffer = await file.arrayBuffer()
      buffer = Buffer.from(arrayBuffer)
    } else {
      const body = await request.json()
      filename = body?.filename || 'upload'
      scope = body?.scope || 'all'
      altText = body?.altText || ''
      slotKey = body?.slotKey || ''

      const parsed = parseBase64DataUrl(body?.base64)
      if (!parsed) {
        return NextResponse.json({ error: 'Invalid upload payload.' }, { status: 400 })
      }
      mimeType = parsed.mimeType
      buffer = parsed.buffer
    }

    if (!isAllowedMimeType(mimeType)) {
      return NextResponse.json(
        { error: `Unsupported file type '${mimeType}'. Allowed: WebP, AVIF, PNG, JPG, GIF, SVG, PDF, MP4, WebM, MOV, OGG.` },
        { status: 400 }
      )
    }

    // Enforce branch scope if non-superadmin editor is uploading to another scope
    if (
      user.role !== 'superadmin' &&
      user.schoolScope !== 'all' &&
      scope !== user.schoolScope
    ) {
      scope = user.schoolScope
    }

    const saved = await saveBufferToUploads({
      buffer,
      originalName: filename,
      mimeType,
      scope,
    })

    await connectToDatabase()

    const mediaType = saved.mimeType.startsWith('video/')
      ? 'video'
      : saved.mimeType === 'application/pdf'
      ? 'pdf'
      : 'image'
    const source = process.env.NODE_ENV === 'production' ? 'production' : 'dev'

    const assetId = `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const asset = await MediaAsset.create({
      assetId,
      filename,
      storedPath: saved.storedPath,
      url: saved.url,
      mimeType: saved.mimeType,
      mediaType,
      source,
      sizeBytes: saved.sizeBytes,
      scope,
      slotKey,
      altText: altText || filename,
      createdBy: user.email || 'admin',
    })

    // Sync into legacy GlobalSection('imageLibrary') for backwards compatibility
    if (saved.mimeType.startsWith('image/')) {
      const libDoc = await GlobalSection.findOne({ key: 'imageLibrary' })
      const currentItems = Array.isArray(libDoc?.data) ? libDoc.data : []
      const updatedItems = [
        {
          id: asset.assetId,
          name: asset.filename,
          url: asset.url,
          scope: asset.scope,
          createdAt: Date.now(),
        },
        ...currentItems,
      ]
      await GlobalSection.findOneAndUpdate(
        { key: 'imageLibrary' },
        { key: 'imageLibrary', data: updatedItems, updatedBy: user.email || 'admin' },
        { upsert: true }
      )
    }

    try {
      revalidatePath('/')
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'upload',
      resourceType: 'media',
      resourceId: asset.assetId,
      scope: asset.scope,
      summary: `Uploaded ${asset.mediaType} "${asset.filename}"`,
    })

    return NextResponse.json({
      success: true,
      url: asset.url,
      asset: {
        id: asset.assetId,
        _id: asset._id.toString(),
        filename: asset.filename,
        url: asset.url,
        mimeType: asset.mimeType,
        mediaType: asset.mediaType,
        source: asset.source,
        sizeBytes: asset.sizeBytes,
        scope: asset.scope,
        slotKey: asset.slotKey,
        altText: asset.altText,
        createdAt: asset.createdAt,
      },
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload file.' },
      { status: 500 }
    )
  }
}
