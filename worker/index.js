/**
 * Worker entry. Static pages come straight from ./out (see [assets] in
 * wrangler.toml); only the API paths listed in run_worker_first reach this
 * file. The handlers in functions/ keep their Pages-style onRequest(context)
 * shape, so this router just builds that context.
 */
import * as store from '../functions/store.js'
import * as load from '../functions/load.js'
import * as me from '../functions/api/me.js'
import * as boards from '../functions/api/boards/index.js'
import * as requests from '../functions/api/requests.js'
import * as board from '../functions/api/boards/[id].js'
import { checkRateLimit } from '../functions/_shared/rate-limit.js'
import { withSecurityHeaders } from '../functions/_shared/headers.js'
import { corsFor } from '../functions/_shared/origin.js'

const routes = [
  { pattern: /^\/store\/?$/, handler: store },
  { pattern: /^\/load\/?$/, handler: load },
  { pattern: /^\/api\/me\/?$/, handler: me },
  { pattern: /^\/api\/boards\/?$/, handler: boards },
  { pattern: /^\/api\/requests\/?$/, handler: requests },
  { pattern: /^\/api\/requests\/([^/]+)\/?$/, handler: requests, params: m => ({ id: m[1] }) },
  { pattern: /^\/api\/requests\/([^/]+)\/(reply)\/?$/, handler: requests, params: m => ({ id: m[1], action: m[2] }) },
  { pattern: /^\/api\/boards\/([^/]+)\/?$/, handler: board, params: m => ({ id: decodeURIComponent(m[1]) }) },
]

function tooManyRequests(retryAfter, cors = {}) {
  return new Response('Too many requests', {
    status: 429,
    headers: { ...cors, 'Retry-After': String(retryAfter) },
  })
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    for (const route of routes) {
      const m = pathname.match(route.pattern)
      if (!m) continue

      // /store and /load rate-limit themselves so they can attach the right CORS headers.
      if (pathname.startsWith('/api/')) {
        const rate = await checkRateLimit(request, env, {
          binding: 'RATE_LIMITER_API',
          prefix: 'api',
          limit: 120,
        })
        if (!rate.ok) {
          return withSecurityHeaders(tooManyRequests(rate.retryAfter, corsFor(request, env)))
        }
      }

      const response = await route.handler.onRequest({
        request,
        env,
        params: route.params ? route.params(m) : {},
        waitUntil: p => ctx.waitUntil(p),
        next: () => env.ASSETS.fetch(request),
      })
      return withSecurityHeaders(response)
    }
    // Anything else under the listed paths falls back to the static site (its 404 page).
    return withSecurityHeaders(await env.ASSETS.fetch(request))
  },
}
