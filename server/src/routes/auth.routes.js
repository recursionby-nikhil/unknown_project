
import { Router } from 'express'
import { z } from 'zod'
import argon2 from 'argon2'
import { randomBytes, createHash } from 'node:crypto'
import { rateLimit, ipKeyGenerator } from 'express-rate-limit'

import { prisma } from '../config/database.js'
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  sessionCookieOptions
} from '../config/session.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { EmailDeliveryError } from '../config/email.js'

import {
  hasFreshVerificationToken,
  issueVerificationToken,
  verifyEmailToken
} from '../services/verification.service.js'

const router = Router()

const AUTH_WINDOW_MS = 15 * 60 * 1000

function normalizedEmailFromRequest(req) {
  const raw = req.body?.email
  return typeof raw === 'string' ? raw.trim().toLowerCase().slice(0, 254) : ''
}

// Campus players often share one public IP through NAT. Keying failed logins
// by IP + account keeps one player's typos from locking out everyone else,
// while still blunting brute force against a single account.
const failedLoginLimiter = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: req =>
    `${ipKeyGenerator(req.ip)}:${normalizedEmailFromRequest(req)}`,
  message: {
    error: 'Too many failed login attempts for this account. Please try again later.'
  }
})

// A per-IP ceiling still stops password spraying across many accounts from
// one host, without punishing normal logins from a shared campus IP.
const loginIpLimiter = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  limit: 100,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many login attempts from this network. Please try again later.'
  }
})

const registerLimiter = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many registration attempts. Please try again later.'
  }
})

const resendVerificationLimiter = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: req =>
    `${ipKeyGenerator(req.ip)}:${normalizedEmailFromRequest(req)}`,
  message: {
    error: 'Too many verification email requests. Please try again later.'
  }
})

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128)
})

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
})

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

// A delivery failure must not fail an otherwise successful registration: the
// token is already stored, so the account can recover via resend-verification.
async function sendVerificationSafely(user) {
  try {
    await issueVerificationToken(user.id, user.email)
    return true
  } catch (error) {
    if (error instanceof EmailDeliveryError) {
      const reason = error.cause
        ? `${error.message}: ${error.cause.message}`
        : error.message

      console.error(
        `[auth] verification email for user ${user.id} was not delivered: ${reason}`
      )
      return false
    }

    throw error
  }
}

router.post('/register', registerLimiter, async (req, res, next) => {
  try {
    const result = registerSchema.safeParse(req.body)

    if (!result.success) {
      return res.status(400).json({
        error: 'Invalid registration data',
        details: result.error.flatten().fieldErrors
      })
    }

    const { fullName, email, password } = result.data

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id
    })

    const user = await prisma.user.create({
      data: {
        fullName,
        email: email.toLowerCase(),
        passwordHash
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        createdAt: true
      }
    })

    const emailSent = await sendVerificationSafely(user)

    return res.status(201).json({
      message: 'Registration successful',
      user,
      emailSent
    })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'An account with this email already exists'
      })
    }

    next(error)
  }
})

router.post('/login', loginIpLimiter, failedLoginLimiter, async (req, res, next) => {
  try {
    const result = loginSchema.safeParse(req.body)

    if (!result.success) {
      return res.status(400).json({
        error: 'Invalid email or password format'
      })
    }

    const { email, password } = result.data

    const user = await prisma.user.findUnique({
      where: {
        email: email.toLowerCase()
      }
    })

    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password'
      })
    }

    const passwordValid = await argon2.verify(
      user.passwordHash,
      password
    )

    if (!passwordValid) {
      return res.status(401).json({
        error: 'Invalid email or password'
      })
    }

    if (!user.emailVerifiedAt) {
      return res.status(403).json({
        error: 'Please verify your email before logging in'
      })
    }

    const token = randomBytes(32).toString('base64url')
    const tokenHash = hashToken(token)

    const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt
      }
    })

    res.cookie(SESSION_COOKIE, token, {
      ...sessionCookieOptions,
      maxAge: SESSION_TTL_MS
    })

    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        emailVerified: Boolean(user.emailVerifiedAt)
      }
    })
  } catch (error) {
    next(error)
  }
})

router.post('/logout', async (req, res, next) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE]

    if (token) {
      await prisma.session.updateMany({
        where: {
          tokenHash: hashToken(token),
          revokedAt: null
        },
        data: {
          revokedAt: new Date()
        }
      })
    }

    res.clearCookie(SESSION_COOKIE, sessionCookieOptions)

    return res.status(200).json({
      message: 'Logged out successfully'
    })
  } catch (error) {
    next(error)
  }
})

router.get('/me', requireAuth, (req, res) => {
  return res.status(200).json({
    user: {
      id: req.user.id,
      fullName: req.user.fullName,
      email: req.user.email,
      emailVerified: Boolean(req.user.emailVerifiedAt)
    }
  })
})

// Verify email using a one-time token
router.post('/verify-email', async (req, res, next) => {
  try {
    const token = z.string().min(20).max(200).safeParse(req.body?.token)

    if (!token.success) {
      return res.status(400).json({
        error: 'Invalid verification token'
      })
    }

    const verified = await verifyEmailToken(token.data)

    if (!verified) {
      return res.status(400).json({
        error:
          'Verification link is invalid, expired or already used. Open the newest verification email, or request a fresh link from the login page.'
      })
    }

    return res.status(200).json({
      message: 'Email verified successfully. You can now log in.'
    })
  } catch (error) {
    next(error)
  }
})

// Resend verification email
router.post('/resend-verification', resendVerificationLimiter, async (req, res, next) => {
  try {
    const result = z.object({
      email: z.string().trim().email().max(254)
    }).safeParse(req.body)

    if (!result.success) {
      return res.status(400).json({
        error: 'A valid email address is required'
      })
    }

    const email = result.data.email.toLowerCase()

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        emailVerifiedAt: true
      }
    })

    // Same response whether the account exists or not.
    if (user && !user.emailVerifiedAt) {
      const alreadySent = await hasFreshVerificationToken(user.id)

      if (!alreadySent) {
        await sendVerificationSafely(user)
      }
    }

    return res.status(200).json({
      message: 'If the account exists and needs verification, a verification link will be sent.'
    })
  } catch (error) {
    next(error)
  }
})

export default router
