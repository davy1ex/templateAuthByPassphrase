import 'dotenv/config'

const ttlMinutes = Number(process.env.SESSION_TTL_MINUTES ?? 60)
const rateLimitIpPerMinute = Number(process.env.RATE_LIMIT_IP_PER_MIN ?? 5)
const rateLimitAccountPerMinute = Number(
  process.env.RATE_LIMIT_ACCOUNT_PER_MIN ?? 20,
)

export const authCookieName = 'example_auth_session'
export const csrfHeaderName = process.env.CSRF_HEADER_NAME ?? 'x-csrf-token'
export const sessionTtlMs = ttlMinutes * 60 * 1000
export const rateLimitSettings = {
  ipPerMinute: Number.isFinite(rateLimitIpPerMinute) && rateLimitIpPerMinute > 0
    ? rateLimitIpPerMinute
    : 5,
  accountPerMinute:
    Number.isFinite(rateLimitAccountPerMinute) && rateLimitAccountPerMinute > 0
      ? rateLimitAccountPerMinute
      : 20,
  windowMs: 60 * 1000,
}
