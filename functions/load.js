import { corsFor } from './_shared/origin.js'
import { checkRateLimit } from './_shared/rate-limit.js'

const TTL_SECONDS = 60 * 60 * 24 * 400
const REFRESH_AFTER_SECONDS = 60 * 60 * 24 * 7 // don't rewrite on every single view
const ID = /^[0-9a-z]{6,16}$/

export async function onRequest(context) {
  const { request, env } = context
  const cors = corsFor(request, env, 'GET, OPTIONS')
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors })

  const rate = await checkRateLimit(request, env, { binding: 'RATE_LIMITER_API', prefix: 'load', limit: 120 })
  if (!rate.ok) {
    return new Response('Too many requests', {
      status: 429,
      headers: { ...cors, 'Retry-After': String(rate.retryAfter) },
    })
  }

  const id = new URL(request.url).searchParams.get('id') || ''
  if (!ID.test(id)) return new Response('Missing or invalid id', { status: 400, headers: cors })
  if (!env.CALENDAR_DATA) return new Response('Storage not configured', { status: 500, headers: cors })

  const { value, metadata } = await env.CALENDAR_DATA.getWithMetadata(id)
  if (!value) return new Response('Not found', { status: 404, headers: cors })

  // Keep links alive while people use them: push the expiry out again
  // (at most once a week per link).
  const now = Math.floor(Date.now() / 1000)
  const refreshedAt = (metadata && metadata.refreshedAt) || 0
  if (now - refreshedAt > REFRESH_AFTER_SECONDS) {
    context.waitUntil(env.CALENDAR_DATA.put(id, value, { expirationTtl: TTL_SECONDS, metadata: { refreshedAt: now } }))
  }

  return new Response(value, {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', ...cors },
  })
}
