import crypto from 'node:crypto'

import { sessionTtlMs } from '../settings.js'

type Session = {
  id: string
  createdAt: Date
  expiresAt: Date
  csrfToken: string | null
  userId: number | null
  role: 'ADMIN' | 'USER' | null
}

const sessions = new Map<string, Session>()

const removeIfExpired = (session: Session) => {
  if (session.expiresAt.getTime() <= Date.now()) {
    sessions.delete(session.id)
    return true
  }

  return false
}

export const createSession = (userId: number, role: 'ADMIN' | 'USER') => {
  const id = crypto.randomUUID()
  const createdAt = new Date()
  const expiresAt = new Date(createdAt.getTime() + sessionTtlMs)

  sessions.set(id, {
    id,
    createdAt,
    expiresAt,
    csrfToken: null,
    userId,
    role,
  })
  return id
}

export const getSession = (id: string) => {
  const session = sessions.get(id)
  if (!session) {
    return null
  }

  return removeIfExpired(session) ? null : session
}

export const deleteSession = (id: string) => {
  sessions.delete(id)
}

const createCsrfToken = () => crypto.randomBytes(32).toString('hex')

export const setSessionCsrfToken = (id: string) => {
  const session = sessions.get(id)
  if (!session) {
    return null
  }

  const token = createCsrfToken()
  session.csrfToken = token
  return token
}
