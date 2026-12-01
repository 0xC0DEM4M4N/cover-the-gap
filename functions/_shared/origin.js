// Which browser origins may call the API from another site.
// Same-origin requests (the app calling its own /api) don't need CORS at all,
// so by default nothing else is allowed. Add extra origins (comma separated)
// with the ALLOWED_ORIGINS variable, e.g. "http://localhost:3000".
export function isAllowedOrigin(origin, env, requestUrl) {
  if (!origin) return false
  try {
    if (requestUrl && new URL(requestUrl).origin === origin) return true
  } catch { /* ignore */ }
  const extra = String((env && env.ALLOWED_ORIGINS) || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  return extra.includes(origin)
}

export function corsFor(request, env, methods = 'GET, POST, DELETE, OPTIONS') {
  const origin = request.headers.get('Origin') || ''
  if (!isAllowedOrigin(origin, env, request.url)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  }
}
