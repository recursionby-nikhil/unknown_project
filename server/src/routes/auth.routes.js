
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

    return res.status(201).json({
      message: 'Registration successful',
      user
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
        email: user.email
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
      email: req.user.email
    }
  })
})

export default router
