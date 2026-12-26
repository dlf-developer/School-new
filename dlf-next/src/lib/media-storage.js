import path from 'path'
import fs from 'fs/promises'
import crypto from 'crypto'
import GlobalSection from '@/models/GlobalSection'
import School from '@/models/School'
import Achievement from '@/models/Achievement'
import BlogPost from '@/models/BlogPost'
import DisclosureDoc from '@/models/DisclosureDoc'

export const UPLOAD_ROOT = path.resolve(process.cwd(), 'storage', 'uploads')

const ALLOWED_MIME_TYPES = new Map([
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/gif', '.gif'],
  ['image/svg+xml', '.svg'],
  ['application/pdf', '.pdf'],
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/quicktime', '.mov'],
  ['video/ogg', '.ogv'],
])

export function isAllowedMimeType(mimeType) {
  return ALLOWED_MIME_TYPES.has(String(mimeType || '').toLowerCase())
}

export function getMaxSizeForMime(mimeType) {
  const lower = String(mimeType).toLowerCase()
  if (lower.startsWith('video/')) return 50 * 1024 * 1024
  if (lower === 'application/pdf') return 15 * 1024 * 1024
  return 8 * 1024 * 1024
}

export function sanitizeBaseName(filename) {
  const base = path.basename(filename || 'asset', path.extname(filename || ''))
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return cleaned || 'asset'
}

export async function saveBufferToUploads({ buffer, originalName, mimeType, scope = 'all' }) {
  const lowerMime = String(mimeType || '').toLowerCase()
  const ext = ALLOWED_MIME_TYPES.get(lowerMime)
  if (!ext) {
    throw new Error(`Unsupported file type: ${mimeType}`)
  }

  const maxBytes = getMaxSizeForMime(lowerMime)
  if (buffer.length > maxBytes) {
    throw new Error(
      `File exceeds maximum size limit (${Math.round(maxBytes / (1024 * 1024))}MB).`
    )
  }

  const safeScope = ['all', 'master', 'dlf-sahibabad', 'dlf-greater-noida'].includes(scope)
    ? scope
    : 'all'

  const safeName = sanitizeBaseName(originalName)
  const uniqueSuffix = crypto.randomBytes(5).toString('hex')
  const finalFilename = `${safeName}-${uniqueSuffix}${ext}`

  const targetDir = path.join(UPLOAD_ROOT, safeScope)
  await fs.mkdir(targetDir, { recursive: true })

  const absolutePath = path.join(targetDir, finalFilename)
  await fs.writeFile(absolutePath, buffer)

  const storedPath = `${safeScope}/${finalFilename}`
  const url = `/api/media/file/${storedPath}`

  return {
    storedPath,
    url,
    sizeBytes: buffer.length,
    mimeType: lowerMime,
    finalFilename,
  }
}

export async function deleteStoredFile(storedPath) {
  if (!storedPath) return
  const resolved = path.resolve(UPLOAD_ROOT, storedPath)
  if (!resolved.startsWith(UPLOAD_ROOT)) return
  try {
    await fs.unlink(resolved)
  } catch {
    // Ignore if file already removed
  }
}

/**
 * Recursively replaces every string occurrence equal to oldUrl with newUrl inside plain JSON values.
 */
function deepReplaceUrl(value, oldUrl, newUrl) {
  if (typeof value === 'string') {
    if (value === oldUrl) {
      return { value: newUrl, count: 1 }
    }
    return { value, count: 0 }
  }

  if (Array.isArray(value)) {
    let total = 0
    const nextArr = value.map((item) => {
      const res = deepReplaceUrl(item, oldUrl, newUrl)
      total += res.count
      return res.value
    })
    return { value: nextArr, count: total }
  }

  if (value && typeof value === 'object') {
    let total = 0
    const nextObj = {}
    for (const [k, v] of Object.entries(value)) {
      const res = deepReplaceUrl(v, oldUrl, newUrl)
      total += res.count
      nextObj[k] = res.value
    }
    return { value: nextObj, count: total }
  }

  return { value, count: 0 }
}

/**
 * Propagates an image/document URL replacement across MongoDB sections, schools, and dynamic collections.
 */
export async function replaceUrlReferencesInDb(oldUrl, newUrl, extraModels = []) {
  if (!oldUrl || !newUrl || oldUrl === newUrl) {
    return { updatedDocuments: 0, replacedOccurrences: 0 }
  }

  const defaultModels = [
    { model: Achievement, fields: ['image'] },
    { model: BlogPost, fields: ['image'] },
    { model: DisclosureDoc, fields: ['pdfUrl'] },
    ...extraModels,
  ]

  let updatedDocuments = 0
  let replacedOccurrences = 0

  const sections = await GlobalSection.find({})
  for (const sec of sections) {
    const res = deepReplaceUrl(sec.data, oldUrl, newUrl)
    if (res.count > 0) {
      sec.data = res.value
      sec.markModified('data')
      await sec.save()
      updatedDocuments += 1
      replacedOccurrences += res.count
    }
  }

  const schools = await School.find({})
  for (const sch of schools) {
    const res = deepReplaceUrl(sch.data, oldUrl, newUrl)
    if (res.count > 0) {
      sch.data = res.value
      sch.markModified('data')
      await sch.save()
      updatedDocuments += 1
      replacedOccurrences += res.count
    }
  }

  for (const { model, fields } of defaultModels) {
    const docs = await model.find({})
    for (const doc of docs) {
      let dirty = false
      for (const field of fields) {
        if (doc[field] === oldUrl) {
          doc[field] = newUrl
          dirty = true
          replacedOccurrences += 1
        }
      }
      if (dirty) {
        await doc.save()
        updatedDocuments += 1
      }
    }
  }

  return { updatedDocuments, replacedOccurrences }
}
