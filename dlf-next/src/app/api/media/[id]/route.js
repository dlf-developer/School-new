import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import MediaAsset from '@/models/MediaAsset'
import GlobalSection from '@/models/GlobalSection'
import { deleteStoredFile } from '@/lib/media-storage'
import { logAdminAction } from '@/lib/audit-log'

const VALID_SCOPES = new Set(['all', 'master', 'dlf-sahibabad', 'dlf-greater-noida'])

export async function PATCH(request, { params }) {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const { id } = await params
    const body = await request.json()
    await connectToDatabase()

    const asset = await MediaAsset.findOne({ assetId: id })
    if (!asset) {
      return NextResponse.json({ error: 'Media asset not found.' }, { status: 404 })
    }

    if (
      user.role !== 'superadmin' &&
      user.schoolScope !== 'all' &&
      asset.scope !== 'all' &&
      asset.scope !== user.schoolScope
    ) {
      return NextResponse.json({ error: 'Forbidden for this branch scope.' }, { status: 403 })
    }

    if (typeof body?.altText === 'string') {
      asset.altText = body.altText.trim().slice(0, 240)
    }
    if (typeof body?.slotKey === 'string') {
      asset.slotKey = body.slotKey.trim().slice(0, 140)
    }
    if (typeof body?.scope === 'string' && VALID_SCOPES.has(body.scope)) {
      if (user.role === 'superadmin' || user.schoolScope === 'all' || body.scope === user.schoolScope) {
        asset.scope = body.scope
      }
    }

    await asset.save()

    await logAdminAction({
      user,
      action: 'update',
      resourceType: 'media',
      resourceId: asset.assetId,
      scope: asset.scope,
      summary: `Updated metadata for "${asset.filename}"`,
    })

    return NextResponse.json({
      success: true,
      asset: {
        id: asset.assetId,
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
    return NextResponse.json(
      { error: error.message || 'Failed to update media metadata.' },
      { status: 500 }
    )
  }
}

export async function DELETE(request, { params }) {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const { id } = await params
    await connectToDatabase()

    const asset = await MediaAsset.findOne({ assetId: id })
    if (!asset) {
      return NextResponse.json({ error: 'Media asset not found.' }, { status: 404 })
    }

    if (asset.source === 'dlf-media') {
      return NextResponse.json(
        { error: 'Synced dlf-media files are protected from deletion.' },
        { status: 403 }
      )
    }

    if (
      user.role !== 'superadmin' &&
      user.schoolScope !== 'all' &&
      asset.scope !== 'all' &&
      asset.scope !== user.schoolScope
    ) {
      return NextResponse.json({ error: 'Forbidden for this branch scope.' }, { status: 403 })
    }

    await deleteStoredFile(asset.storedPath)
    await MediaAsset.deleteOne({ _id: asset._id })

    // Clean from legacy imageLibrary array if present
    const libDoc = await GlobalSection.findOne({ key: 'imageLibrary' })
    if (libDoc && Array.isArray(libDoc.data)) {
      libDoc.data = libDoc.data.filter((item) => item.id !== id && item.url !== asset.url)
      libDoc.markModified('data')
      await libDoc.save()
    }

    await logAdminAction({
      user,
      action: 'delete',
      resourceType: 'media',
      resourceId: id,
      scope: asset.scope,
      summary: `Deleted media "${asset.filename}"`,
    })

    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete media asset.' },
      { status: 500 }
    )
  }
}
