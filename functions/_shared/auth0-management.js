/**
 * Optional Auth0 Management API helper, used only when an account is deleted.
 *
 * Configure AUTH0_MGMT_CLIENT_ID and AUTH0_MGMT_CLIENT_SECRET (a Machine to
 * Machine app with the `delete:users` scope) to remove the identity as well as
 * the app data. Without them the app data is still deleted, and the Auth0
 * identity is left for support to remove.
 */

let cachedToken = null
let cachedUntil = 0

async function managementToken(env) {
  if (cachedToken && cachedUntil > Date.now() + 30_000) return cachedToken

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: env.AUTH0_MGMT_CLIENT_ID,
    client_secret: env.AUTH0_MGMT_CLIENT_SECRET,
    audience: `https://${env.AUTH0_DOMAIN}/api/v2/`,
  })

  const resp = await fetch(`https://${env.AUTH0_DOMAIN}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  if (!resp.ok) throw new Error(`Auth0 management token failed (${resp.status})`)

  const data = await resp.json()
  cachedToken = data.access_token
  cachedUntil = Date.now() + (Number(data.expires_in) || 3600) * 1000
  return cachedToken
}

/** Returns true when the identity was deleted, false when management credentials are not configured. */
export async function deleteAuth0User(env, sub) {
  if (!env.AUTH0_DOMAIN || !env.AUTH0_MGMT_CLIENT_ID || !env.AUTH0_MGMT_CLIENT_SECRET) return false

  const token = await managementToken(env)
  const resp = await fetch(`https://${env.AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(sub)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })

  // 404 means the identity is already gone, which is the outcome we want.
  if (resp.status === 204 || resp.status === 404) return true
  throw new Error(`Auth0 user deletion failed (${resp.status})`)
}
