import { Router } from 'express'

import { requireCsrfToken } from '../middleware/csrf.js'
import { createLoginRateLimit, resetAccountLimit } from '../middleware/rateLimit.js'
import { logLoginAttempt } from '../services/loginAudit.js'
import {
  createSession,
  deleteSession,
  getSession,
  setSessionCsrfToken,
} from '../services/sessionStore.js'
import { getUserByEmail, verifyPassword } from '../services/users.js'
import { authCookieName, csrfHeaderName, sessionTtlMs } from '../settings.js'

export const authRouter = Router()

const loginRateLimit = createLoginRateLimit({
  accountKeyResolver: (req) =>
    typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : 'primary',
})

authRouter.post('/login', loginRateLimit, async (req, res) => {
  const { email, password } = req.body ?? {}
  const auditMeta = {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  }

  if (typeof email !== 'string' || email.trim().length === 0) {
    void logLoginAttempt({
      ...auditMeta,
      success: false,
      reason: 'missing_email',
    })
    return res.status(400).json({ message: 'Email is required' })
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
    const user = await getUserByEmail(email)
    if (!user) {
      void logLoginAttempt({
        ...auditMeta,
        success: false,
        reason: 'user_missing',
      })
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      void logLoginAttempt({
        ...auditMeta,
        success: false,
        reason: 'invalid_password',
      })
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    const sessionId = createSession(user.id, user.role)
    const csrfToken = setSessionCsrfToken(sessionId)
    res.cookie(authCookieName, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: sessionTtlMs,
    })

    resetAccountLimit('primary')
    void logLoginAttempt({ ...auditMeta, success: true })

    return res.json({
      authenticated: true,
      csrfToken,
      csrfHeaderName,
      role: user.role,
    })
  } catch (_error) {
    void logLoginAttempt({
      ...auditMeta,
      success: false,
      reason: 'auth_unavailable',
    })
    return res.status(500).json({ message: 'Auth service unavailable' })
  }
})

authRouter.get('/me', (req, res) => {
  const sessionId = req.cookies?.[authCookieName]
  const session = sessionId ? getSession(sessionId) : null
  if (!session) {
    return res.json({ authenticated: false })
  }

  const csrfToken = session.csrfToken ?? setSessionCsrfToken(sessionId)
  return res.json({
    authenticated: true,
    csrfToken,
    csrfHeaderName,
    role: session.role,
  })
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
