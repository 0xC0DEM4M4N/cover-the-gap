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
import * as board from '../functions/api/boards/[id].js'

const routes = [
  { pattern: /^\/store\/?$/, handler: store },
  { pattern: /^\/load\/?$/, handler: load },
  { pattern: /^\/api\/me\/?$/, handler: me },
  { pattern: /^\/api\/boards\/?$/, handler: boards },
  { pattern: /^\/api\/boards\/([^/]+)\/?$/, handler: board, params: m => ({ id: decodeURIComponent(m[1]) }) },
]

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    for (const route of routes) {
      const m = pathname.match(route.pattern)
      if (!m) continue
      return route.handler.onRequest({
        request,
        env,
        params: route.params ? route.params(m) : {},
        waitUntil: p => ctx.waitUntil(p),
        next: () => env.ASSETS.fetch(request),
      })
    }
    // Anything else under the listed paths falls back to the static site (its 404 page).
    return env.ASSETS.fetch(request)
  },
}
