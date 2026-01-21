import { prisma } from './prismaClient.js'

type LoginAuditInput = {
  success: boolean
  reason?: string | null
  ip?: string | null
  userAgent?: string | null
}

export const logLoginAttempt = async ({
  success,
  reason,
  ip,
  userAgent,
}: LoginAuditInput) => {
  try {
    await prisma.loginAudit.create({
      data: {
        success,
        reason: reason ?? null,
        ip: ip ?? null,
        userAgent: userAgent ?? null,
      },
    })
  } catch (_error) {
    // Avoid blocking auth flow if audit logging fails.
  }
}
