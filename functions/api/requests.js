import { corsFor } from '../_shared/origin.js'
import { checkRateLimit } from '../_shared/rate-limit.js'

/**
 * Questions to helpers and their answers. Both are encrypted in the browser
 * with a key that only the link holds, so this only ever stores ciphertext.
 *
 *   POST   /api/requests             store a question
 *   GET    /api/requests/:id         read it, with the answer if there is one
 *   PUT    /api/requests/:id/reply   answer it (needs the reply token, which comes from the key)
 *   DELETE /api/requests/:id         cancel it (needs the asker's own token)
 */
const HEX = /^[0-9a-f]+$/i
const IV = /^[0-9a-f]{24}$/i
const HASH = /^[0-9a-f]{64}$/i
const ID = /^[0-9a-z]{12,24}$/
const MAX_QUESTION = 32 * 1024 // hex characters
const MAX_REPLY = 8 * 1024
const DAY = 60 * 60 * 24

function reply(body, status, cors) {
  const json = body !== null && typeof body === 'object'
  return new Response(json ? JSON.stringify(body) : body, {
    status,
    headers: { 'Content-Type': json ? 'application/json' : 'text/plain', 'Cache-Control': 'private, no-store', ...cors },
  })
}

async function sha256Hex(text) {
  const out = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(out), b => b.toString(16).padStart(2, '0')).join('')
}

async function holds(token, hash) {
  return typeof token === 'string' && token.length <= 128 && (await sha256Hex(token)) === hash
}

/** Kept until two weeks after the last date asked about; at least 30 days, at most 400. */
export function ttlFor(lastDate, now = Date.now()) {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(String(lastDate)) ? Date.parse(lastDate + 'T00:00:00Z') : NaN
  const days = Number.isNaN(t) ? 30 : Math.ceil((t - now) / (DAY * 1000)) + 14
  return Math.min(400, Math.max(30, days)) * DAY
}

async function readBody(request, max) {
  if (Number(request.headers.get('Content-Length') || 0) > max + 1024) return null
  const text = await request.text()
  if (text.length > max + 1024) return null
  try { return JSON.parse(text) } catch { return null }
}

const sealed = (b, max) => b && typeof b.ciphertext === 'string' && b.ciphertext.length <= max && HEX.test(b.ciphertext) && typeof b.iv === 'string' && IV.test(b.iv)

export async function onRequest({ request, env, params = {} }) {
  const cors = corsFor(request, env, 'GET, POST, PUT, DELETE, OPTIONS')
  const { method } = request
  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })

  // Browsers send Origin with every write; refuse writes from other sites.
  const origin = request.headers.get('Origin')
  if (method !== 'GET' && origin && !cors['Access-Control-Allow-Origin']) return reply('Forbidden', 403, cors)

  const kv = env.CALENDAR_DATA
  if (!kv) return reply('Storage not configured: bind a KV namespace named CALENDAR_DATA', 500, cors)
  const { id, action } = params

  if (!id) {
    if (method !== 'POST') return reply('Method not allowed', 405, cors)
    // Same cap as share uploads: anyone can store one without an account.
    const rate = await checkRateLimit(request, env, { binding: 'RATE_LIMITER_STORE', prefix: 'ask', limit: 20 })
    if (!rate.ok) return reply('Too many requests', 429, { ...cors, 'Retry-After': String(rate.retryAfter) })
    const b = await readBody(request, MAX_QUESTION)
    if (!sealed(b, MAX_QUESTION) || !HASH.test(b.replyHash || '') || !HASH.test(b.ownerHash || '')) return reply('Invalid request', 400, cors)
    const newId = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => (n % 36).toString(36)).join('')
    const expirationTtl = ttlFor(b.lastDate)
    const expires = Math.floor(Date.now() / 1000) + expirationTtl
    await kv.put('req:' + newId, JSON.stringify({ ciphertext: b.ciphertext, iv: b.iv, replyHash: b.replyHash, ownerHash: b.ownerHash, expires }), { expirationTtl })
    return reply({ id: newId }, 200, cors)
  }

  if (!ID.test(id)) return reply('Not found', 404, cors)
  const stored = await kv.get('req:' + id, 'json')
  if (!stored) return reply('Not found', 404, cors)

  if (action === 'reply') {
    if (method !== 'PUT') return reply('Method not allowed', 405, cors)
    const b = await readBody(request, MAX_REPLY)
    if (!sealed(b, MAX_REPLY)) return reply('Invalid request', 400, cors)
    if (!(await holds(b.token, stored.replyHash))) return reply('Forbidden', 403, cors)
    const left = Math.max(60, stored.expires - Math.floor(Date.now() / 1000))
    await kv.put('rep:' + id, JSON.stringify({ ciphertext: b.ciphertext, iv: b.iv }), { expirationTtl: left })
    return reply({ ok: true }, 200, cors)
  }

  if (method === 'GET') {
    const answer = await kv.get('rep:' + id, 'json')
    return reply({ ciphertext: stored.ciphertext, iv: stored.iv, ...(answer ? { reply: answer } : {}) }, 200, cors)
  }
  if (method === 'DELETE') {
    const b = await readBody(request, 1024)
    if (!(await holds(b && b.token, stored.ownerHash))) return reply('Forbidden', 403, cors)
    await Promise.all([kv.delete('req:' + id), kv.delete('rep:' + id)])
    return reply({ ok: true }, 200, cors)
  }
  return reply('Method not allowed', 405, cors)
}
