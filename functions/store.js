import { corsFor } from './_shared/origin.js'
import { checkRateLimit } from './_shared/rate-limit.js'

// Encrypted share blobs. The browser encrypts the plan and keeps the key in the
// link, so this endpoint only ever sees ciphertext.
const MAX_CIPHERTEXT_HEX = 400 * 1024 // ~200 KB of encrypted plan
const TTL_SECONDS = 60 * 60 * 24 * 400 // ~13 months; refreshed every time the link is opened
const HEX = /^[0-9a-f]+$/i

function reply(body, status, cors, json = false) {
  return new Response(body, {
    status,
    headers: { ...(json ? { 'Content-Type': 'application/json' } : {}), ...cors },
  })
}

export async function onRequest(context) {
  const { request, env } = context
  const cors = corsFor(request, env, 'POST, OPTIONS')

  if (request.method === 'OPTIONS') return reply(null, 204, cors)
  if (request.method !== 'POST') return reply('Method not allowed', 405, cors)

  // Browsers always send Origin on cross-site POSTs; refuse other sites.
  const origin = request.headers.get('Origin')
  if (origin && !cors['Access-Control-Allow-Origin']) return reply('Forbidden', 403, cors)

  // Unauthenticated uploads need a ceiling: 20 a minute per IP is well above
  // what a person sharing plans will ever do. Check the origin first so a
  // hostile page cannot burn a visitor's allowance.
  const rate = await checkRateLimit(request, env, { binding: 'RATE_LIMITER_STORE', prefix: 'store', limit: 20 })
  if (!rate.ok) {
    return reply('Too many requests', 429, { ...cors, 'Retry-After': String(rate.retryAfter) })
  }

  const length = Number(request.headers.get('Content-Length') || 0)
  if (length > MAX_CIPHERTEXT_HEX + 1024) return reply('Too large', 413, cors)

  let body
  try {
    body = await request.json()
  } catch {
    return reply('Invalid JSON', 400, cors)
  }
  const { ciphertext, iv } = body || {}
  if (typeof ciphertext !== 'string' || typeof iv !== 'string' || !HEX.test(ciphertext) || !/^[0-9a-f]{24}$/i.test(iv)) {
    return reply('Missing or invalid ciphertext or iv', 400, cors)
  }
  if (ciphertext.length > MAX_CIPHERTEXT_HEX) return reply('Too large', 413, cors)

  if (!env.CALENDAR_DATA) {
    return reply('Storage not configured: bind a KV namespace named CALENDAR_DATA', 500, cors)
  }

  const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 12)
  await env.CALENDAR_DATA.put(id, JSON.stringify({ ciphertext, iv }), { expirationTtl: TTL_SECONDS })

  return reply(JSON.stringify({ id }), 200, cors, true)
}
