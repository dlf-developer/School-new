import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import MediaAsset from '@/models/MediaAsset'
import {
  saveBufferToUploads,
  deleteStoredFile,
  isAllowedMimeType,
  replaceUrlReferencesInDb,
} from '@/lib/media-storage'

export async function PUT(request, { params }) {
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

    const oldUrl = asset.url
    const oldStoredPath = asset.storedPath
    let newUrl = ''
    let propagate = true

    const contentType = request.headers.get('content-type') || ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file')
      propagate = formData.get('propagate') !== 'false'

      if (!file || typeof file === 'string') {
        return NextResponse.json({ error: 'Replacement file is required.' }, { status: 400 })
      }
      if (!isAllowedMimeType(file.type)) {
        return NextResponse.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 })
      }

      const buffer = Buffer.from(await file.arrayBuffer())
      const saved = await saveBufferToUploads({
        buffer,
        originalName: file.name || asset.filename,
        mimeType: file.type,
        scope: asset.scope,
      })

      asset.filename = file.name || asset.filename
      asset.storedPath = saved.storedPath
      asset.url = saved.url
      asset.mimeType = saved.mimeType
      asset.sizeBytes = saved.sizeBytes
      newUrl = saved.url
      await asset.save()

      if (oldStoredPath) {
        await deleteStoredFile(oldStoredPath)
      }
    } else {
      const body = await request.json()
      newUrl = typeof body?.newUrl === 'string' ? body.newUrl.trim() : ''
      propagate = body?.propagate !== false

      if (!newUrl) {
        return NextResponse.json({ error: 'Replacement URL is required.' }, { status: 400 })
      }

      asset.url = newUrl
      if (typeof body?.altText === 'string') asset.altText = body.altText
      await asset.save()
    }

    let propagationSummary = { updatedDocuments: 0, replacedOccurrences: 0 }
    if (propagate && oldUrl && newUrl && oldUrl !== newUrl) {
      propagationSummary = await replaceUrlReferencesInDb(oldUrl, newUrl)
    }

    try {
      revalidatePath('/')
      revalidatePath('/[...slug]', 'page')
      revalidatePath('/school/[schoolId]', 'page')
      revalidatePath('/school/[schoolId]/[...slug]', 'page')
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      oldUrl,
      newUrl,
      propagation: propagationSummary,
      asset: {
        id: asset.assetId,
        filename: asset.filename,
        url: asset.url,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        scope: asset.scope,
      },
    })
  } catch (error) {
    console.error('Replace media error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to replace media asset.' },
      { status: 500 }
    )
  }
}
