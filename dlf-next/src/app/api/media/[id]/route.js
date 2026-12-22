import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import MediaAsset from '@/models/MediaAsset'
import GlobalSection from '@/models/GlobalSection'
import { deleteStoredFile } from '@/lib/media-storage'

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

    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete media asset.' },
      { status: 500 }
    )
  }
}
