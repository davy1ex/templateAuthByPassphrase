import bcrypt from 'bcryptjs'

import { prisma } from './prismaClient.js'

export type UserRole = 'ADMIN' | 'USER'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

export const isValidEmail = (email: string) => emailRegex.test(email)

export const hashPassword = async (password: string) => bcrypt.hash(password, 12)

export const verifyPassword = async (password: string, hash: string) =>
  bcrypt.compare(password, hash)

export const getUserByEmail = async (email: string) =>
  prisma.user.findUnique({ where: { email: normalizeEmail(email) } })

export const getUserById = async (id: number) =>
  prisma.user.findUnique({ where: { id } })

export const listUsers = async () =>
  prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  })

export const createUser = async ({
  email,
  password,
  role,
}: {
  email: string
  password: string
  role: UserRole
}) => {
  const passwordHash = await hashPassword(password)
  return prisma.user.create({
    data: {
      email: normalizeEmail(email),
      passwordHash,
      role,
    },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export const updateUser = async ({
  id,
  email,
  password,
  role,
}: {
  id: number
  email?: string | null
  password?: string | null
  role?: UserRole | null
}) => {
  const data: {
    email?: string
    passwordHash?: string
    role?: UserRole
  } = {}

  if (email) {
    data.email = normalizeEmail(email)
  }
  if (password) {
    data.passwordHash = await hashPassword(password)
  }
  if (role) {
    data.role = role
  }

  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export const deleteUser = async (id: number) =>
  prisma.user.delete({ where: { id } })

export const countAdmins = async () =>
  prisma.user.count({ where: { role: 'ADMIN' } })
