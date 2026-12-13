import {
  generateId,
  verifyAuth0Token,
  getOrCreateUser,
  jsonResponse,
  errorResponse,
  corsHeaders,
  handleOptions,
} from '../../_shared/auth.js'

const MAX_BOARD_NAME_LENGTH = 120
const MAX_STATE_JSON_SIZE = 100 * 1024

export async function onRequest(context) {
  const { request, env } = context

  const optionsResponse = handleOptions(request, env)
  if (optionsResponse) return optionsResponse

  const claims = await verifyAuth0Token(request, env)
  if (!claims) {
    return errorResponse('Unauthorized', 401, corsHeaders(request, env))
  }

  if (!env.COVER_THE_GAP_DB) {
    return errorResponse('Database binding missing', 500, corsHeaders(request, env))
  }

  const user = await getOrCreateUser(env, claims.sub, claims.email, claims.emailVerified)
  if (!user) {
    if (!claims.emailVerified) {
      return errorResponse('Please verify your email address before using your account', 403, corsHeaders(request, env))
    }
    return errorResponse('Unable to load user', 500, corsHeaders(request, env))
  }

  if (request.method === 'GET') {
    try {
      const { results } = await env.COVER_THE_GAP_DB.prepare(
        'SELECT id, name, updated_at FROM boards WHERE user_id = ?1 ORDER BY updated_at DESC'
      ).bind(user.id).all()

      return jsonResponse({ boards: results || [] }, 200, corsHeaders(request, env))
    } catch (err) {
      console.error('list boards error:', err)
      return errorResponse(err.message || 'Something went wrong', 500, corsHeaders(request, env))
    }
  }

  if (request.method === 'POST') {
    try {
      const body = await request.json()
      const name = String(body.name || '').trim()
      const state = body.state

      if (!name) {
        return errorResponse('Board name is required', 400, corsHeaders(request, env))
      }
      if (name.length > MAX_BOARD_NAME_LENGTH) {
        return errorResponse('Board name is too long', 400, corsHeaders(request, env))
      }
      if (!state || typeof state !== 'object') {
        return errorResponse('Board state is required', 400, corsHeaders(request, env))
      }

      const stateJson = JSON.stringify(state)
      if (stateJson.length > MAX_STATE_JSON_SIZE) {
        return errorResponse('Board state is too large', 413, corsHeaders(request, env))
      }

      const now = new Date().toISOString()
      const boardId = generateId('brd')

      await env.COVER_THE_GAP_DB.prepare(
        `INSERT INTO boards (id, user_id, name, state_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(user_id, name) DO UPDATE SET
           state_json = excluded.state_json,
           updated_at = excluded.updated_at`
      ).bind(boardId, user.id, name, stateJson, now, now).run()

      const board = await env.COVER_THE_GAP_DB.prepare(
        'SELECT id, name, updated_at FROM boards WHERE user_id = ?1 AND name = ?2'
      ).bind(user.id, name).first()

      return jsonResponse({ board }, 200, corsHeaders(request, env))
    } catch (err) {
      console.error('save board error:', err)
      return errorResponse(err.message || 'Something went wrong', 500, corsHeaders(request, env))
    }
  }

  return errorResponse('Method not allowed', 405, corsHeaders(request, env))
}
