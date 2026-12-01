export interface AuthUser {
  id: string
  email: string
}

let getTokenFn: (() => Promise<string | null>) | null = null

export function setTokenGetter(fn: () => Promise<string | null>) {
  getTokenFn = fn
}

export async function authFetch(input: RequestInfo, init?: RequestInit): Promise<Response> {
  const token = await getTokenFn?.()
  const headers = new Headers(init?.headers)
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  return fetch(input, { ...init, headers })
}
