/**
 * Edge-compatible HS256 JWT verification using Web Crypto API.
 * Used by Next.js middleware (Edge runtime) where Node crypto/jsonwebtoken are unavailable.
 */

function base64UrlToUint8Array(base64Url) {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((base64Url.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function decodeBase64UrlJson(base64Url) {
  const bytes = base64UrlToUint8Array(base64Url)
  const text = new TextDecoder().decode(bytes)
  return JSON.parse(text)
}

export async function verifyJwtEdge(token, secret) {
  if (!token || !secret || typeof token !== 'string') return null

  const parts = token.split('.')
  if (parts.length !== 3) return null

  const [headerB64, payloadB64, signatureB64] = parts

  try {
    const header = decodeBase64UrlJson(headerB64)
    if (header?.alg !== 'HS256') return null

    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )

    const signingInput = encoder.encode(`${headerB64}.${payloadB64}`)
    const signature = base64UrlToUint8Array(signatureB64)

    const isValid = await crypto.subtle.verify('HMAC', key, signature, signingInput)
    if (!isValid) return null

    const payload = decodeBase64UrlJson(payloadB64)
    if (payload?.exp && Date.now() >= payload.exp * 1000) {
      return null
    }

    return payload
  } catch {
    return null
  }
}
