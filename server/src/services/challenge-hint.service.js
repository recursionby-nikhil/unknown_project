import { prisma } from '../config/database.js'
import { getParticipantChallenges } from './challenge.service.js'
import { hintPenalty } from '../utils/scoring.util.js'

// Reuse the progression service so hint access obeys the same rules as
// challenge access: LIVE event, active individual registration and
// sequential unlock.
async function getChallengeForParticipant(slug, challengeSlug, userId) {
  const progress = await getParticipantChallenges(slug, userId)

  const challengeProgress = progress.challenges.find(
    challenge => challenge.slug === challengeSlug
  )

  if (!challengeProgress) {
    throw new Error('CHALLENGE_NOT_FOUND')
  }

  if (!challengeProgress.isUnlocked) {
    throw new Error('CHALLENGE_LOCKED')
  }

  const challenge = await prisma.challenge.findUnique({
    where: {
      eventId_slug: {
        eventId: progress.eventId,
        slug: challengeSlug
      }
    },
    select: {
      id: true,
      status: true,
      points: true
    }
  })

  if (!challenge || challenge.status !== 'PUBLISHED') {
    throw new Error('CHALLENGE_NOT_FOUND')
  }

  return { progress, challenge }
}

export async function getChallengeHints(slug, challengeSlug, userId) {
  const { progress, challenge } = await getChallengeForParticipant(
    slug,
    challengeSlug,
    userId
  )

  const hints = await prisma.challengeHint.findMany({
    where: {
      eventId: progress.eventId,
      challengeId: challenge.id
    },
    orderBy: { orderNumber: 'asc' },
    select: {
      id: true,
      orderNumber: true,
      content: true
    }
  })

  const unlocks = await prisma.hintUnlock.findMany({
    where: {
      eventId: progress.eventId,
      registrationId: progress.registrationId,
      hintId: { in: hints.map(hint => hint.id) }
    },
    select: { hintId: true }
  })

  const unlockedIds = new Set(unlocks.map(unlock => unlock.hintId))

  // The next hint a participant may unlock: the lowest order they have
  // not unlocked yet.
  const nextHint = hints.find(hint => !unlockedIds.has(hint.id)) ?? null

  // Surface the penalty before the unlock button, so the cost is never a
  // surprise. Unlocks belong to one individual registration.
  const penalty = hintPenalty(challenge.points, unlockedIds.size)

  return {
    challengeId: challenge.id,
    basePoints: challenge.points,
    hintsUnlocked: unlockedIds.size,
    pointsPerHint: penalty.pointsPerHint,
    pointsDeducted: penalty.pointsDeducted,
    pointsIfSolved: penalty.awardedPoints,
    hints: hints.map(hint => {
      const isUnlocked = unlockedIds.has(hint.id)

      return {
        id: hint.id,
        orderNumber: hint.orderNumber,
        isUnlocked,
        isNext: nextHint?.id === hint.id,

        // Locked hint content is never sent to the client.
        ...(isUnlocked ? { content: hint.content } : {})
      }
    })
  }
}

export async function unlockChallengeHint(
  slug,
  challengeSlug,
  hintId,
  userId
) {
  const { progress, challenge } = await getChallengeForParticipant(
    slug,
    challengeSlug,
    userId
  )

  return prisma.$transaction(async tx => {
    // Serialize with solve transactions for this event.
    await tx.$queryRaw`
      SELECT "id"
      FROM "Event"
      WHERE "id" = ${progress.eventId}
      FOR UPDATE
    `

    // Recheck the individual registration after acquiring the lock.
    const registration = await tx.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: progress.eventId,
          userId
        }
      },
      select: {
        id: true,
        status: true
      }
    })

    if (!registration || registration.status !== 'ACTIVE') {
      throw new Error('REGISTRATION_REQUIRED')
    }

    const hint = await tx.challengeHint.findUnique({
      where: {
        id_eventId: { id: hintId, eventId: progress.eventId }
      },
      select: {
        id: true,
        challengeId: true,
        orderNumber: true,
        content: true
      }
    })

    if (!hint || hint.challengeId !== challenge.id) {
      throw new Error('HINT_NOT_FOUND')
    }

    const hints = await tx.challengeHint.findMany({
      where: {
        eventId: progress.eventId,
        challengeId: challenge.id
      },
      select: { id: true, orderNumber: true }
    })

    const earlierHintIds = hints
      .filter(item => item.orderNumber < hint.orderNumber)
      .map(item => item.id)

    if (earlierHintIds.length > 0) {
      const unlockedEarlier = await tx.hintUnlock.count({
        where: {
          eventId: progress.eventId,
          registrationId: registration.id,
          hintId: { in: earlierHintIds }
        }
      })

      if (unlockedEarlier < earlierHintIds.length) {
        throw new Error('HINT_ORDER_VIOLATION')
      }
    }

    // Each hint is unlocked for this participant only. skipDuplicates makes
    // retries idempotent.
    await tx.hintUnlock.createMany({
      data: [
        {
          eventId: progress.eventId,
          hintId: hint.id,
          registrationId: registration.id
        }
      ],
      skipDuplicates: true
    })

    return {
      hint: {
        id: hint.id,
        orderNumber: hint.orderNumber,
        content: hint.content
      }
    }
  })
}
