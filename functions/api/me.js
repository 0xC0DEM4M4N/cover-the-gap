import {
  verifyAuth0Token,
  getOrCreateUser,
  jsonResponse,
  errorResponse,
  corsHeaders,
  handleOptions,
} from '../_shared/auth.js'
import { deleteAuth0User } from '../_shared/auth0-management.js'

export async function onRequest(context) {
  const { request, env } = context

  const optionsResponse = handleOptions(request, env)
  if (optionsResponse) return optionsResponse

  const cors = corsHeaders(request, env)

  try {
    const claims = await verifyAuth0Token(request, env)
    if (!claims) {
      // The client uses this on load; a signed-out visitor is not an error.
      if (request.method === 'GET') return jsonResponse({ user: null }, 200, cors)
      return errorResponse('Unauthorized', 401, cors)
    }

    if (!env.COVER_THE_GAP_DB) {
      return errorResponse('Database binding missing', 500, cors)
    }

    const user = await getOrCreateUser(env, claims.sub, claims.email, claims.emailVerified)
    if (!user) {
      if (!claims.emailVerified) {
        return errorResponse('Please verify your email address before using your account', 403, cors)
      }
      return errorResponse('Unable to load user', 500, cors)
    }

    if (request.method === 'GET') {
      return jsonResponse({
        user: {
          id: user.id,
          email: user.email,
        },
      }, 200, cors)
    }

    if (request.method === 'DELETE') {
      try {
        await env.COVER_THE_GAP_DB.batch([
          env.COVER_THE_GAP_DB.prepare('DELETE FROM boards WHERE user_id = ?1').bind(user.id),
          env.COVER_THE_GAP_DB.prepare('DELETE FROM users WHERE id = ?1').bind(user.id),
        ])
      } catch (err) {
        console.error('delete account error:', err)
        return errorResponse('Could not delete the account', 500, cors)
      }

      // Best effort: the app data is already gone, so a failure here is logged
      // for support rather than shown as a failed deletion.
      let identityDeleted = false
      try {
        identityDeleted = await deleteAuth0User(env, claims.sub)
      } catch (err) {
        console.error('auth0 user deletion error:', err)
      }

      return jsonResponse({ deleted: true, identityDeleted }, 200, cors)
    }

    return errorResponse('Method not allowed', 405, cors)
  } catch (err) {
    console.error('me error:', err)
    return errorResponse('Something went wrong', 500, cors)
  }
}
