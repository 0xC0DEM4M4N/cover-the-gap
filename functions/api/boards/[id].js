import {
  verifyAuth0Token,
  getOrCreateUser,
  jsonResponse,
  errorResponse,
  corsHeaders,
  handleOptions,
} from '../../_shared/auth.js'

export async function onRequest(context) {
  const { request, env } = context
  const id = context.params.id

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
      const board = await env.COVER_THE_GAP_DB.prepare(
        'SELECT id, name, state_json, updated_at FROM boards WHERE id = ?1 AND user_id = ?2'
      ).bind(id, user.id).first()

      if (!board) {
        return errorResponse('Board not found', 404, corsHeaders(request, env))
      }

      return jsonResponse({
        board: {
          id: board.id,
          name: board.name,
          updatedAt: board.updated_at,
          state: JSON.parse(board.state_json),
        },
      }, 200, corsHeaders(request, env))
    } catch (err) {
      console.error('get board error:', err)
      return errorResponse(err.message || 'Something went wrong', 500, corsHeaders(request, env))
    }
  }

  if (request.method === 'DELETE') {
    try {
      const result = await env.COVER_THE_GAP_DB.prepare(
        'DELETE FROM boards WHERE id = ?1 AND user_id = ?2'
      ).bind(id, user.id).run()

      if (result.meta?.changes === 0) {
        return errorResponse('Board not found', 404, corsHeaders(request, env))
      }

      return jsonResponse({ deleted: true }, 200, corsHeaders(request, env))
    } catch (err) {
      console.error('delete board error:', err)
      return errorResponse(err.message || 'Something went wrong', 500, corsHeaders(request, env))
    }
  }

  return errorResponse('Method not allowed', 405, corsHeaders(request, env))
}
