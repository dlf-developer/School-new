import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function loadEnvLocal() {
  const envPath = path.resolve(__dirname, '..', '.env.local')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split('\n')
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let val = trimmed.slice(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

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

function inferScope(relPath) {
  const p = relPath.toLowerCase()
  if (p.startsWith('images/dlps/') || p.startsWith('dlps-campus/') || p.includes('dlps')) {
    return 'dlf-sahibabad'
  }
  if (p.startsWith('images/dlws/') || p.startsWith('videos/school-dlws/') || p.includes('dlws')) {
    return 'dlf-greater-noida'
  }
  if (
    p.startsWith('pedagogy/') ||
    p.startsWith('images/what-sets-us-apart/') ||
    p.startsWith('videos/master-hero/')
  ) {
    return 'master'
  }
  return 'all'
}

function encodeMediaUrl(relPath) {
  const encoded = relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
  return `/media/${encoded}`
}

async function main() {
  loadEnvLocal()
  const mongoUri = process.env.MONGODB_URI
  if (!mongoUri) {
    throw new Error('MONGODB_URI missing in dlf-next/.env.local')
  }

  const tsvPath = process.argv[2]
  if (!tsvPath || !fs.existsSync(tsvPath)) {
    throw new Error(`Inventory TSV file not found: ${tsvPath}`)
  }

  const lines = fs
    .readFileSync(tsvPath, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  await mongoose.connect(mongoUri)
  const collection = mongoose.connection.collection('mediaassets')

  const ops = []
  let skipped = 0
  const counts = { image: 0, video: 0, pdf: 0 }

  for (const line of lines) {
    const parts = line.split('\t')
    if (parts.length < 3) {
      skipped += 1
      continue
    }
    const sizeBytes = Number(parts[0]) || 0
    const mtimeSec = Number(parts[1]) || Date.now() / 1000
    const relPath = parts.slice(2).join('\t').replace(/^\/+/, '')

    const ext = path.extname(relPath).toLowerCase()
    const mimeType = EXT_TO_MIME[ext]
    if (!mimeType) {
      skipped += 1
      continue
    }

    let mediaType = 'image'
    if (mimeType.startsWith('image/')) {
      counts.image += 1
      mediaType = 'image'
    } else if (mimeType.startsWith('video/')) {
      counts.video += 1
      mediaType = 'video'
    } else if (mimeType === 'application/pdf') {
      counts.pdf += 1
      mediaType = 'pdf'
    }

    const filename = path.basename(relPath)
    const dir = path.posix.dirname(relPath)
    const folder = dir === '.' ? 'root' : dir
    const url = encodeMediaUrl(relPath)
    const scope = inferScope(relPath)
    const assetId = `dlf-media-${crypto.createHash('sha1').update(relPath).digest('hex').slice(0, 12)}`
    const mtimeDate = new Date(Math.round(mtimeSec * 1000))
    const altText = filename
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim()

    ops.push({
      updateOne: {
        filter: { url },
        update: {
          $setOnInsert: {
            assetId,
            createdBy: 'dlf-media-sync',
            createdAt: mtimeDate,
          },
          $set: {
            filename,
            storedPath: '',
            mimeType,
            mediaType,
            source: 'dlf-media',
            sizeBytes,
            scope,
            slotKey: folder,
            altText,
            updatedAt: mtimeDate,
          },
        },
        upsert: true,
      },
    })
  }

  let upserted = 0
  let modified = 0
  const batchSize = 100
  for (let i = 0; i < ops.length; i += batchSize) {
    const batch = ops.slice(i, i + batchSize)
    const res = await collection.bulkWrite(batch, { ordered: false })
    upserted += res.upsertedCount || 0
    modified += res.modifiedCount || 0
  }

  const totalInDb = await collection.countDocuments()
  console.log(
    JSON.stringify(
      { processed: ops.length, skipped, counts, upserted, modified, totalInDb },
      null,
      2
    )
  )

  await mongoose.disconnect()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
