const SAFE_PROTOCOLS = ['https:', 'http:', 'tel:', 'mailto:']

export function isSafeUrl(value, { allowRelative = true, allowEmpty = true } = {}) {
  const raw = String(value ?? '').trim()
  if (!raw) return allowEmpty
  if (allowRelative && (raw.startsWith('/') && !raw.startsWith('//'))) {
    return true
  }
  if (raw.startsWith('#')) return allowRelative
  try {
    const parsed = new URL(raw)
    return SAFE_PROTOCOLS.includes(parsed.protocol.toLowerCase())
  } catch {
    return false
  }
}

export function sanitizeUrlOrEmpty(value, options) {
  const raw = String(value ?? '').trim()
  return isSafeUrl(raw, options) ? raw : ''
}

export function validateUrlMap(entries = {}) {
  const invalid = []
  for (const [label, value] of Object.entries(entries)) {
    if (!isSafeUrl(value)) {
      invalid.push(label)
    }
  }
  return invalid
}
