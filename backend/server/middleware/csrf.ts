import type { RequestHandler } from 'express'

import { getSession } from '../services/sessionStore.js'
import { authCookieName, csrfHeaderName } from '../settings.js'

export const requireCsrfToken: RequestHandler = (req, res, next) => {
  const sessionId = req.cookies?.[authCookieName]
  const session = sessionId ? getSession(sessionId) : null
  if (!session) {
    return res.status(401).json({ message: 'Not authenticated' })
  }

  const token = req.get(csrfHeaderName)
  if (!token || token !== session.csrfToken) {
    return res.status(403).json({ message: 'Invalid CSRF token' })
  }

  return next()
}
