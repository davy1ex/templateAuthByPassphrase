import { request } from '../../../shared/api/http'

export type AuthStatus = {
  authenticated: boolean
  csrfToken?: string | null
}

export const login = async (password: string) =>
  request<AuthStatus>('/login', {
    method: 'POST',
    json: { password },
  })

export const logout = async (csrfToken?: string | null) =>
  request<{ ok: boolean }>('/logout', {
    method: 'POST',
    headers: csrfToken ? { 'x-csrf-token': csrfToken } : undefined,
  })

export const me = async () => request<AuthStatus>('/me')
