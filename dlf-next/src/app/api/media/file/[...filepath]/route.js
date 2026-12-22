import { NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs/promises'
import { UPLOAD_ROOT } from '@/lib/media-storage'

const EXT_TO_MIME = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
}

export async function GET(request, { params }) {
  try {
    const { filepath } = await params
    const segments = Array.isArray(filepath) ? filepath : [filepath]
    const relativePath = segments.join('/')
    const absolutePath = path.resolve(UPLOAD_ROOT, relativePath)

    if (!absolutePath.startsWith(UPLOAD_ROOT)) {
      return NextResponse.json({ error: 'Invalid path.' }, { status: 400 })
    }

    const fileBuffer = await fs.readFile(absolutePath)
    const ext = path.extname(absolutePath).toLowerCase()
    const contentType = EXT_TO_MIME[ext] || 'application/octet-stream'

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 })
  }
}
