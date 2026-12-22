/**
 * Simple in-memory sliding-window rate limiter for auth and form endpoints.
 */

const buckets = new Map()

function cleanupExpired(now) {
  if (buckets.size < 1000) return
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key)
    }
  }
}

export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return request.headers.get('x-real-ip') || 'unknown'
}

export function checkRateLimit(key, { maxAttempts = 8, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now()
  cleanupExpired(now)

  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= now) {
    return { allowed: true, remaining: maxAttempts, retryAfterSeconds: 0 }
  }

  if (existing.count >= maxAttempts) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
    return { allowed: false, remaining: 0, retryAfterSeconds }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - existing.count),
    retryAfterSeconds: 0,
  }
}

export function recordRateLimitHit(key, { windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now()
  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return
  }
  existing.count += 1
}

export function clearRateLimit(key) {
  buckets.delete(key)
}
