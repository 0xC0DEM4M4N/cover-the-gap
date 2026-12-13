import { corsFor } from './origin.js'
export function generateId(prefix = 'id') {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const random = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => chars[b % chars.length]).join('')
  return `${prefix}_${random}`
}

export function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  })
}

export function errorResponse(message, status = 400, extraHeaders = {}) {
  return jsonResponse({ error: message }, status, extraHeaders)
}

// Kept for the existing callers: only echoes origins we trust (see origin.js).
export function corsHeaders(request, env) {
  return corsFor(request, env)
}

export function handleOptions(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsFor(request, env) })
  }
  return null
}

function base64UrlDecode(str) {
  const padding = '='.repeat((4 - (str.length % 4)) % 4)
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/') + padding
  const decoded = atob(base64)
  return new TextDecoder().decode(Uint8Array.from(decoded, c => c.charCodeAt(0)))
}

function base64UrlToArrayBuffer(str) {
  const padding = '='.repeat((4 - (str.length % 4)) % 4)
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/') + padding
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

let jwksCache = null
let jwksCacheExpiry = 0

async function getAuth0JWKS(domain) {
  if (jwksCache && jwksCacheExpiry > Date.now()) {
    return jwksCache
  }
  const resp = await fetch(`https://${domain}/.well-known/jwks.json`)
  if (!resp.ok) {
    throw new Error(`Failed to fetch Auth0 JWKS: ${resp.status}`)
  }
  jwksCache = await resp.json()
  jwksCacheExpiry = Date.now() + 1000 * 60 * 60 // 1 hour
  return jwksCache
}

async function importAuth0Key(jwk) {
  return crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: jwk.alg, use: jwk.use },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  )
}

export async function verifyAuth0Token(request, env) {
  const authHeader = request.headers.get('Authorization') || ''
  const match = authHeader.match(/^Bearer (.+)$/)
  if (!match) return null

  const token = match[1]
  const domain = env.AUTH0_DOMAIN
  if (!domain) {
    throw new Error('AUTH0_DOMAIN not configured')
  }

  const [headerB64, payloadB64, signatureB64] = token.split('.')
  if (!headerB64 || !payloadB64 || !signatureB64) return null

  let header
  let payload
  try {
    header = JSON.parse(base64UrlDecode(headerB64))
    payload = JSON.parse(base64UrlDecode(payloadB64))
  } catch {
    return null
  }

  const now = Math.floor(Date.now() / 1000)
  if (payload.exp && payload.exp < now) return null
  if (payload.nbf && payload.nbf > now) return null
  if (payload.iss !== `https://${domain}/`) return null
  if (env.AUTH0_AUDIENCE) {
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
    if (!audiences.includes(env.AUTH0_AUDIENCE)) return null
  }

  const jwks = await getAuth0JWKS(domain)
  const key = jwks.keys.find(k => k.kid === header.kid)
  if (!key) return null

  const publicKey = await importAuth0Key(key)
  const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  const signature = base64UrlToArrayBuffer(signatureB64)

  const valid = await crypto.subtle.verify(
    { name: 'RSASSA-PKCS1-v1_5' },
    publicKey,
    signature,
    data
  )

  if (!valid) return null

  return {
    sub: payload.sub,
    email: payload.email,
    emailVerified: payload.email_verified === true,
  }
}

export async function getOrCreateUser(env, sub, email, emailVerified = false) {
  if (!sub || !email) return null

  const normalizedEmail = normalizeEmail(email)

  // Find by Auth0 sub first. A sub already bound to a user is proof enough:
  // the account has been used before under this identity.
  let user = await env.COVER_THE_GAP_DB.prepare(
    'SELECT id, email FROM users WHERE auth0_sub = ?1'
  ).bind(sub).first()

  if (user) return user

  // Existing user with the same email — link Auth0 sub, but only when Auth0
  // has verified the address. Otherwise a new sign-up could attach itself to
  // someone else's account and take over their saved plans.
  user = await env.COVER_THE_GAP_DB.prepare(
    'SELECT id, email FROM users WHERE email = ?1'
  ).bind(normalizedEmail).first()

  if (user) {
    if (!emailVerified) return null
    await env.COVER_THE_GAP_DB.prepare(
      'UPDATE users SET auth0_sub = ?1 WHERE id = ?2'
    ).bind(sub, user.id).run()
    return user
  }

  // Create new user. New accounts are allowed before verification: there is
  // no existing data to take over, and blocking here would break sign-up.
  const id = generateId('usr')
  await env.COVER_THE_GAP_DB.prepare(
    'INSERT INTO users (id, email, auth0_sub, created_at) VALUES (?1, ?2, ?3, ?4)'
  ).bind(id, normalizedEmail, sub, new Date().toISOString()).run()

  return { id, email: normalizedEmail }
}
