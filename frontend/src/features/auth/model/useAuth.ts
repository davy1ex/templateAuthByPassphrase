import { useCallback, useEffect, useMemo, useState } from 'react'

import * as authApi from '../api/authApi'

type AuthState = {
  authenticated: boolean
  checking: boolean
  processing: boolean
  error: string | null
  csrfToken: string | null
  csrfHeaderName: string
  role: 'ADMIN' | 'USER' | null
}

export const useAuth = () => {
  const [state, setState] = useState<AuthState>({
    authenticated: false,
    checking: true,
    processing: false,
    error: null,
    csrfToken: null,
    csrfHeaderName: 'x-csrf-token',
    role: null,
  })

  const refresh = useCallback(async () => {
    setState((prev) => ({ ...prev, checking: true, error: null }))

    try {
      const data = await authApi.me()
      setState({
        authenticated: data.authenticated,
        checking: false,
        processing: false,
        error: null,
        csrfToken: data.authenticated ? data.csrfToken ?? null : null,
        csrfHeaderName: data.csrfHeaderName ?? 'x-csrf-token',
        role: data.authenticated ? data.role ?? null : null,
      })
    } catch (error) {
      setState({
        authenticated: false,
        checking: false,
        processing: false,
        error: error instanceof Error ? error.message : 'Network error',
        csrfToken: null,
        csrfHeaderName: 'x-csrf-token',
        role: null,
      })
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, processing: true, error: null }))

    try {
      const data = await authApi.login(email, password)
      setState({
        authenticated: data.authenticated,
        checking: false,
        processing: false,
        error: null,
        csrfToken: data.authenticated ? data.csrfToken ?? null : null,
        csrfHeaderName: data.csrfHeaderName ?? 'x-csrf-token',
        role: data.authenticated ? data.role ?? null : null,
      })
      return true
    } catch (error) {
      setState({
        authenticated: false,
        checking: false,
        processing: false,
        error: error instanceof Error ? error.message : 'Invalid password',
        csrfToken: null,
        csrfHeaderName: 'x-csrf-token',
        role: null,
      })
      return false
    }
  }, [])

  const logout = useCallback(async () => {
    setState((prev) => ({ ...prev, processing: true, error: null }))
    try {
      await authApi.logout(state.csrfToken, state.csrfHeaderName)
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'Not authenticated') {
        throw error
      }
    } finally {
      setState({
        authenticated: false,
        checking: false,
        processing: false,
        error: null,
        csrfToken: null,
        csrfHeaderName: 'x-csrf-token',
        role: null,
      })
    }
  }, [state.csrfToken, state.csrfHeaderName])

  return useMemo(
    () => ({
      ...state,
      refresh,
      login,
      logout,
    }),
    [state, refresh, login, logout],
  )
}
