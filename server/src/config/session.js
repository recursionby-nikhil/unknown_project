export const SESSION_COOKIE = 'pu_session'

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
}
