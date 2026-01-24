import { request } from '../../../shared/api/http'

export type AuthStatus = {
  authenticated: boolean
  csrfToken?: string | null
  csrfHeaderName?: string | null
  role?: 'ADMIN' | 'USER' | null
}

export const login = async (email: string, password: string) =>
  request<AuthStatus>('/login', {
    method: 'POST',
    json: { email, password },
  })

export const logout = async (
  csrfToken?: string | null,
  csrfHeaderName?: string | null,
) =>
  request<{ ok: boolean }>('/logout', {
    method: 'POST',
    headers:
      csrfToken && csrfHeaderName
        ? { [csrfHeaderName]: csrfToken }
        : csrfToken
          ? { 'x-csrf-token': csrfToken }
          : undefined,
  })

export const me = async () => request<AuthStatus>('/me')
