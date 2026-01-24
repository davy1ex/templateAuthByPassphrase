import bcrypt from 'bcryptjs'
import 'dotenv/config'

import { PrismaClient, UserRole } from '@prisma/client'

const prisma = new PrismaClient()

const ensureEnv = (value: string | undefined, name: string) => {
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} is required to seed the first admin`)
  }
  return value.trim()
}

const seed = async () => {
  const existingUsers = await prisma.user.count()
  if (existingUsers > 0) {
    return
  }

  const email = ensureEnv(process.env.ADMIN_EMAIL, 'ADMIN_EMAIL')
  const password = ensureEnv(process.env.ADMIN_PASSWORD, 'ADMIN_PASSWORD')
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters')
  }

  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: UserRole.ADMIN,
    },
  })
}

seed()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
