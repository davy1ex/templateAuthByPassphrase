import type { RequestHandler } from 'express'

import { rateLimitSettings } from '../settings.js'

type Counter = {
  count: number
  resetAt: number
}

const ipCounters = new Map<string, Counter>()
const accountCounters = new Map<string, Counter>()

const getCounter = (store: Map<string, Counter>, key: string) => {
  const now = Date.now()
  const current = store.get(key)
  if (!current || current.resetAt <= now) {
    const next = { count: 0, resetAt: now + rateLimitSettings.windowMs }
    store.set(key, next)
    return next
  }

  return current
}

const consume = (store: Map<string, Counter>, key: string, limit: number) => {
  const counter = getCounter(store, key)
  counter.count += 1
  const remaining = limit - counter.count
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((counter.resetAt - Date.now()) / 1000),
  )

  return {
    allowed: remaining >= 0,
    retryAfterSeconds,
  }
}

export const resetAccountLimit = (key: string) => {
  accountCounters.delete(key)
}

export const createLoginRateLimit = (options?: {
  accountKeyResolver?: (req: Parameters<RequestHandler>[0]) => string
}) => {
  const resolveAccountKey =
    options?.accountKeyResolver ?? (() => 'primary')

  const handler: RequestHandler = (req, res, next) => {
    const ipResult = consume(ipCounters, req.ip, rateLimitSettings.ipPerMinute)
    const accountKey = resolveAccountKey(req)
    const accountResult = consume(
      accountCounters,
      accountKey,
      rateLimitSettings.accountPerMinute,
    )

    if (!ipResult.allowed || !accountResult.allowed) {
      const retryAfterSeconds = Math.max(
        ipResult.retryAfterSeconds,
        accountResult.retryAfterSeconds,
      )
      res.setHeader('Retry-After', String(retryAfterSeconds))
      return res.status(429).json({
        message: 'Too many login attempts. Please try again later.',
      })
    }

    return next()
  }

  return handler
}
