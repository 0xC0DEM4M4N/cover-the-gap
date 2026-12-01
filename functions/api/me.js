import {
  verifyAuth0Token,
  getOrCreateUser,
  jsonResponse,
  errorResponse,
  corsHeaders,
  handleOptions,
} from '../_shared/auth.js'

export async function onRequest(context) {
  const { request, env } = context

  const optionsResponse = handleOptions(request, env)
  if (optionsResponse) return optionsResponse

  if (request.method !== 'GET') {
    return errorResponse('Method not allowed', 405, corsHeaders(request, env))
  }

  try {
    const claims = await verifyAuth0Token(request, env)
    if (!claims) {
      return jsonResponse({ user: null }, 200, corsHeaders(request, env))
    }

    const user = await getOrCreateUser(env, claims.sub, claims.email)
    if (!user) {
      return errorResponse('Unable to load user', 500, corsHeaders(request, env))
    }

    return jsonResponse({
      user: {
        id: user.id,
        email: user.email,
      },
    }, 200, corsHeaders(request, env))
  } catch (err) {
    console.error('me error:', err)
    return errorResponse('Something went wrong', 500, corsHeaders(request, env))
  }
}
