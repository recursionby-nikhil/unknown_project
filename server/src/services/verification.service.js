
import { randomBytes, createHash } from 'node:crypto'
import { prisma } from '../config/database.js'
import { sendVerificationEmail } from '../config/email.js'

const TOKEN_TTL_MS = 30 * 60 * 1000

function hashToken(token) {
  return createHash('sha256')
    .update(token)
    .digest('hex')
}

export async function issueVerificationToken(userId, email) {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashToken(token)

  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS)

  await prisma.$transaction(async (tx) => {
    // Only expired rows are cleared. A resend must never invalidate a link
    // already sitting in someone's inbox — every emailed link stays usable
    // until it expires or until the account is verified.
    await tx.verificationToken.deleteMany({
      where: {
        userId,
        purpose: 'EMAIL_VERIFICATION',
        expiresAt: { lte: new Date() }
      }
    })

    await tx.verificationToken.create({
      data: {
        userId,
        tokenHash,
        purpose: 'EMAIL_VERIFICATION',
        expiresAt
      }
    })
  })

  try {
    await sendVerificationEmail(email, buildVerificationUrl(token))
  } catch (error) {
    // Never keep an undelivered token: it wastes a cooldown slot and can never
    // reach the user. Resending will issue a fresh one.
    await prisma.verificationToken.deleteMany({ where: { tokenHash } })
    throw error
  }
}

// Used to coalesce impatient resend clicks / a resend right after registering,
// so one account cannot burn the email provider's quota with duplicate mail.
export async function hasFreshVerificationToken(userId, maxAgeMs = 60_000) {
  const count = await prisma.verificationToken.count({
    where: {
      userId,
      purpose: 'EMAIL_VERIFICATION',
      usedAt: null,
      expiresAt: { gt: new Date() },
      createdAt: { gt: new Date(Date.now() - maxAgeMs) }
    }
  })

  return count > 0
}

function buildVerificationUrl(token) {
  const appUrl = process.env.APP_URL

  if (!appUrl && process.env.NODE_ENV === 'production') {
    // A localhost link in a real inbox is worse than a loud failure.
    throw new Error('APP_URL must be set in production')
  }

  const frontendUrl = appUrl || 'http://localhost:5173'

  return `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`
}

export async function verifyEmailToken(token) {
  const tokenHash = hashToken(token)
  const now = new Date()

  return prisma.$transaction(async (tx) => {
    const record = await tx.verificationToken.findUnique({
      where: { tokenHash }
    })

    if (
      !record ||
      record.purpose !== 'EMAIL_VERIFICATION' ||
      record.usedAt ||
      record.expiresAt <= now
    ) {
      return false
    }

    const claimed = await tx.verificationToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expiresAt: { gt: now }
      },
      data: {
        usedAt: now
      }
    })

    if (claimed.count !== 1) {
      return false
    }

    await tx.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: now }
    })

    // Every other outstanding link dies with this one, so an old email cannot
    // verify the account a second time.
    await tx.verificationToken.deleteMany({
      where: {
        userId: record.userId,
        purpose: 'EMAIL_VERIFICATION',
        usedAt: null
      }
    })

    return true
  })
}
