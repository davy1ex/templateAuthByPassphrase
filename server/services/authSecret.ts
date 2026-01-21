import { prisma } from './prismaClient.js'

export const getAuthSecret = async () => prisma.authSecret.findFirst()
