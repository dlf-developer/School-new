import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import MediaAsset from '@/models/MediaAsset'
import GlobalSection from '@/models/GlobalSection'
import { deleteStoredFile } from '@/lib/media-storage'
import { logAdminAction } from '@/lib/audit-log'

export async function DELETE() {
  const { user, errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  if (user.role !== 'superadmin') {
    return NextResponse.json(
      { error: 'Only superadmins can bulk-delete dev uploads.' },
      { status: 403 }
    )
  }

  try {
    await connectToDatabase()

    // Strictly delete ONLY assets tagged source: 'dev'
    const devAssets = await MediaAsset.find({ source: 'dev' })
    if (devAssets.length === 0) {
      return NextResponse.json({ success: true, deletedCount: 0 })
    }

    const deletedIds = new Set(devAssets.map((a) => a.assetId))
    const deletedUrls = new Set(devAssets.map((a) => a.url))

    for (const asset of devAssets) {
      await deleteStoredFile(asset.storedPath)
    }

    const res = await MediaAsset.deleteMany({ source: 'dev' })

    await logAdminAction({
      user,
      action: 'cleanup',
      resourceType: 'media',
      resourceId: 'source:dev',
      scope: 'all',
      summary: `Cleaned up ${res.deletedCount || devAssets.length} dev media upload(s)`,
    })

    const libDoc = await GlobalSection.findOne({ key: 'imageLibrary' })
    if (libDoc && Array.isArray(libDoc.data)) {
      libDoc.data = libDoc.data.filter(
        (item) => !deletedIds.has(item.id) && !deletedUrls.has(item.url)
      )
      libDoc.markModified('data')
      await libDoc.save()
    }

    return NextResponse.json({
      success: true,
      deletedCount: res.deletedCount || devAssets.length,
    })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete dev uploads.' },
      { status: 500 }
    )
  }
}
