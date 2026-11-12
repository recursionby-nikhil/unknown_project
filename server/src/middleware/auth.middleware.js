
import { createHash } from 'node:crypto'
import { prisma } from '../config/database.js'
import {
  SESSION_COOKIE,
  sessionCookieOptions
} from '../config/session.js'

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE]

    if (!token) {
      return res.status(401).json({
        error: 'Authentication required'
      })
    }

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    const session = await prisma.session.findUnique({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            emailVerifiedAt: true
          }
        }
      }
    })

    if (!session) {
      res.clearCookie(SESSION_COOKIE, sessionCookieOptions)

      return res.status(401).json({
        error: 'Session expired or invalid'
      })
    }

    await prisma.session.update({
      where: { id: session.id },
      data: { lastUsedAt: new Date() }
    })

    req.user = session.user
    req.sessionId = session.id

    next()
  } catch (error) {
    next(error)
  }
}
