import { NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs/promises'
import { UPLOAD_ROOT } from '@/lib/media-storage'

const EXT_TO_MIME = {
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogv': 'video/ogg',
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

    const stat = await fs.stat(absolutePath)
    const totalSize = stat.size
    const ext = path.extname(absolutePath).toLowerCase()
    const contentType = EXT_TO_MIME[ext] || 'application/octet-stream'

    const range = request.headers.get('range')
    if (range && contentType.startsWith('video/')) {
      const match = /bytes=(\d+)-(\d*)/.exec(range)
      if (match) {
        const start = parseInt(match[1], 10)
        const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1
        if (start < totalSize && start <= end) {
          const chunkSize = end - start + 1
          const fh = await fs.open(absolutePath, 'r')
          const buffer = Buffer.alloc(chunkSize)
          await fh.read(buffer, 0, chunkSize, start)
          await fh.close()

          return new NextResponse(buffer, {
            status: 206,
            headers: {
              'Content-Type': contentType,
              'Content-Range': `bytes ${start}-${end}/${totalSize}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(chunkSize),
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
        }
      }
    }

    const fileBuffer = await fs.readFile(absolutePath)
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(totalSize),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 })
  }
}
