/**
 * Best-effort rate limiting.
 *
 * Production uses Cloudflare's Rate Limiting binding (see wrangler.toml) when
 * it is present. The in-isolate fallback keeps local dev and previews honest,
 * but it is not a substitute for the binding: isolates are short-lived and
 * per-location, so it can only ever be approximate.
 */

const buckets = new Map()
const MAX_BUCKETS = 10_000

/** Cloudflare always sets CF-Connecting-IP in production; X-Forwarded-For is only a local-dev convenience. */
export function clientKey(request) {
  const ip = request.headers.get('CF-Connecting-IP')
  if (ip) return ip
  const forwarded = request.headers.get('X-Forwarded-For')
  return (forwarded && forwarded.split(',')[0].trim()) || 'unknown'
}

/** Pure decision so the fallback can be tested without timers. */
export function decide(bucket, now, limit, windowMs) {
  if (!bucket || bucket.reset <= now) {
    return { allowed: true, count: 1, reset: now + windowMs, retryAfter: Math.ceil(windowMs / 1000) }
  }
  const retryAfter = Math.max(1, Math.ceil((bucket.reset - now) / 1000))
  if (bucket.count >= limit) {
    return { allowed: false, count: bucket.count, reset: bucket.reset, retryAfter }
  }
  return { allowed: true, count: bucket.count + 1, reset: bucket.reset, retryAfter }
}

/**
 * @param {Request} request
 * @param {Record<string, unknown>} env
 * @param {{ binding: string, prefix: string, limit?: number, windowSeconds?: number }} options
 * @returns {Promise<{ ok: boolean, retryAfter: number }>}
 */
export async function checkRateLimit(request, env, { binding, prefix, limit = 60, windowSeconds = 60 }) {
  const key = `${prefix}:${clientKey(request)}`
  const limiter = env && env[binding]

  if (limiter && typeof limiter.limit === 'function') {
    try {
      const { success } = await limiter.limit({ key })
      return { ok: success, retryAfter: windowSeconds }
    } catch (err) {
      // A misconfigured binding should not take the site down; fall through to
      // the local limiter and log it for the operator.
      console.error('rate limiter error:', err)
    }
  }

  const now = Date.now()
  const windowMs = windowSeconds * 1000
  const next = decide(buckets.get(key), now, limit, windowMs)
  buckets.set(key, { count: next.count, reset: next.reset })

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k)
    if (buckets.size > MAX_BUCKETS) buckets.clear()
  }

  return { ok: next.allowed, retryAfter: next.retryAfter }
}
