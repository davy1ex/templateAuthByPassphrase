import bcrypt from 'bcryptjs'
import { Router } from 'express'

import { requireCsrfToken } from '../middleware/csrf.js'
import { createLoginRateLimit, resetAccountLimit } from '../middleware/rateLimit.js'
import { getAuthSecret } from '../services/authSecret.js'
import { logLoginAttempt } from '../services/loginAudit.js'
import {
  createSession,
  deleteSession,
  getSession,
  setSessionCsrfToken,
} from '../services/sessionStore.js'
import { authCookieName, sessionTtlMs } from '../settings.js'

export const authRouter = Router()

const loginRateLimit = createLoginRateLimit()

authRouter.post('/login', loginRateLimit, async (req, res) => {
  const { password } = req.body ?? {}
  const auditMeta = {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  }

  if (typeof password !== 'string' || password.trim().length === 0) {
    void logLoginAttempt({
      ...auditMeta,
      success: false,
      reason: 'missing_password',
    })
    return res.status(400).json({ message: 'Password is required' })
  }

  try {
    const secret = await getAuthSecret()
    if (!secret) {
      void logLoginAttempt({
        ...auditMeta,
        success: false,
        reason: 'secret_missing',
      })
      return res.status(500).json({ message: 'Auth secret not configured' })
    }

    const isValid = await bcrypt.compare(password, secret.passwordHash)
    if (!isValid) {
      void logLoginAttempt({
        ...auditMeta,
        success: false,
        reason: 'invalid_password',
      })
      return res.status(401).json({ message: 'Invalid password' })
    }
  } catch (_error) {
    void logLoginAttempt({
      ...auditMeta,
      success: false,
      reason: 'auth_unavailable',
    })
    return res.status(500).json({ message: 'Auth service unavailable' })
  }

  const sessionId = createSession()
  const csrfToken = setSessionCsrfToken(sessionId)
  res.cookie(authCookieName, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: sessionTtlMs,
  })

  resetAccountLimit('primary')
  void logLoginAttempt({ ...auditMeta, success: true })

  return res.json({ authenticated: true, csrfToken })
})

authRouter.get('/me', (req, res) => {
  const sessionId = req.cookies?.[authCookieName]
  const session = sessionId ? getSession(sessionId) : null
  if (!session) {
    return res.json({ authenticated: false })
  }

  const csrfToken = session.csrfToken ?? setSessionCsrfToken(sessionId)
  return res.json({ authenticated: true, csrfToken })
})

authRouter.post('/logout', requireCsrfToken, (req, res) => {
  const sessionId = req.cookies?.[authCookieName]
  if (sessionId) {
    deleteSession(sessionId)
  }

  res.clearCookie(authCookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  res.json({ ok: true })
})
