import type { NextFunction, Request, Response } from 'express'
import { Router } from 'express'

import { requireCsrfToken } from '../middleware/csrf.js'
import { getSession } from '../services/sessionStore.js'
import {
  countAdmins,
  createUser,
  getUserById,
  isValidEmail,
  listUsers,
  updateUser,
  deleteUser,
} from '../services/users.js'
import { authCookieName } from '../settings.js'

export const adminUsersRouter = Router()

const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  const sessionId = req.cookies?.[authCookieName]
  const session = sessionId ? getSession(sessionId) : null
  if (!session) {
    return res.status(401).json({ message: 'Unauthorized' })
  }
  if (session.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Forbidden' })
  }
  return next()
}

adminUsersRouter.use(requireAdmin)

adminUsersRouter.get('/users', async (_req, res) => {
  const users = await listUsers()
  res.json({ users })
})

adminUsersRouter.post('/users', requireCsrfToken, async (req, res) => {
  const { email, password, role } = req.body ?? {}

  if (typeof email !== 'string' || !isValidEmail(email)) {
    return res.status(400).json({ message: 'Valid email is required' })
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' })
  }
  const normalizedRole = role === 'ADMIN' ? 'ADMIN' : 'USER'

  const user = await createUser({
    email,
    password,
    role: normalizedRole,
  })

  res.status(201).json({ user })
})

adminUsersRouter.patch('/users/:id', requireCsrfToken, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'Invalid user id' })
  }

  const { email, password, role } = req.body ?? {}
  if (!email && !password && !role) {
    return res.status(400).json({ message: 'No fields to update' })
  }

  if (email && (typeof email !== 'string' || !isValidEmail(email))) {
    return res.status(400).json({ message: 'Valid email is required' })
  }
  if (password && (typeof password !== 'string' || password.length < 8)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' })
  }

  const targetUser = await getUserById(id)
  if (!targetUser) {
    return res.status(404).json({ message: 'User not found' })
  }

  const normalizedRole =
    role === 'ADMIN' || role === 'USER' ? (role as 'ADMIN' | 'USER') : null

  if (normalizedRole === 'USER' && targetUser.role === 'ADMIN') {
    const adminCount = await countAdmins()
    if (adminCount <= 1) {
      return res.status(400).json({ message: 'Cannot demote the last admin' })
    }
  }

  const user = await updateUser({
    id,
    email: typeof email === 'string' ? email : null,
    password: typeof password === 'string' ? password : null,
    role: normalizedRole,
  })

  res.json({ user })
})

adminUsersRouter.delete('/users/:id', requireCsrfToken, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) {
    return res.status(400).json({ message: 'Invalid user id' })
  }

  const targetUser = await getUserById(id)
  if (!targetUser) {
    return res.status(404).json({ message: 'User not found' })
  }

  if (targetUser.role === 'ADMIN') {
    const adminCount = await countAdmins()
    if (adminCount <= 1) {
      return res.status(400).json({ message: 'Cannot delete the last admin' })
    }
  }

  await deleteUser(id)
  res.json({ ok: true })
})
