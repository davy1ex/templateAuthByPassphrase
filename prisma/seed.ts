import bcrypt from 'bcryptjs'
import 'dotenv/config'

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const seed = async () => {
  const password = process.env.AUTH_PASSWORD ?? 'change-me'
  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.authSecret.upsert({
    where: { id: 1 },
    update: { passwordHash },
    create: { id: 1, passwordHash },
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
