import { prisma } from '../config/database.js'
import { hintPenalty } from '../utils/scoring.util.js'

export async function getParticipantChallenges(slug, userId) {
  const event = await prisma.event.findUnique({
    where: { slug },
    select: {
      id: true,
      status: true
    }
  })

  if (!event) {
    throw new Error('EVENT_NOT_FOUND')
  }

  if (event.status !== 'LIVE') {
    throw new Error('EVENT_NOT_LIVE')
  }

  const registration = await prisma.eventRegistration.findUnique({
    where: {
      eventId_userId: {
        eventId: event.id,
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

  const challenges = await prisma.challenge.findMany({
    where: {
      eventId: event.id,
      status: 'PUBLISHED'
    },
    orderBy: [
      { sortOrder: 'asc' },
      { createdAt: 'asc' }
    ],
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      category: true,
      difficulty: true,
      points: true,
      sortOrder: true,
      isOptional: true
    }
  })

  // Points are snapshotted per solve when the flag is accepted, after the
  // hint penalty. Never recompute a solved challenge from its base points.
  const solves = await prisma.challengeSolve.findMany({
    where: {
      eventId: event.id,
      registrationId: registration.id
    },
    select: {
      challengeId: true,
      pointsAwarded: true
    }
  })

  const awardedByChallenge = new Map(
    solves.map(solve => [solve.challengeId, solve.pointsAwarded])
  )

  const solvedIds = new Set(awardedByChallenge.keys())

  const earnedPoints = solves.reduce(
    (total, solve) => total + solve.pointsAwarded,
    0
  )

  // Hint unlocks belong to the individual registration. They only matter
  // for unsolved challenges: a solve freezes its award at submission time.
  const hintUnlocks = await prisma.hintUnlock.findMany({
    where: {
      eventId: event.id,
      registrationId: registration.id
    },
    select: {
      hint: {
        select: {
          challengeId: true
        }
      }
    }
  })

  const hintsUsedByChallenge = new Map()

  for (const unlock of hintUnlocks) {
    const challengeId = unlock.hint.challengeId
    hintsUsedByChallenge.set(
      challengeId,
      (hintsUsedByChallenge.get(challengeId) ?? 0) + 1
    )
  }

  const relevantMainChallenges = challenges.filter(
    challenge => !challenge.isOptional
  )

  const mainProgress = new Map()

  relevantMainChallenges.forEach((challenge, index) => {
    const previousChallenges = relevantMainChallenges.slice(0, index)

    const unlocked = previousChallenges.every(
      previous => solvedIds.has(previous.id)
    )

    mainProgress.set(challenge.id, unlocked)
  })

  return {
    eventId: event.id,
    registrationId: registration.id,
    earnedPoints,

    challenges: challenges.map(challenge => {
      const solved = solvedIds.has(challenge.id)

      const unlocked = challenge.isOptional
        ? true
        : mainProgress.get(challenge.id) ?? false

      const hintsUsed = hintsUsedByChallenge.get(challenge.id) ?? 0
      const penalty = hintPenalty(challenge.points, hintsUsed)

      // A solved challenge keeps the award that was snapshotted when it was
      // solved; later hint unlocks must not rewrite history.
      const pointsAwarded = solved
        ? awardedByChallenge.get(challenge.id)
        : null

      return {
        id: challenge.id,
        title: challenge.title,
        slug: challenge.slug,
        category: challenge.category,
        difficulty: challenge.difficulty,
        points: challenge.points,
        sortOrder: challenge.sortOrder,
        isOptional: challenge.isOptional,

        hintsUsed,
        pointsDeducted: solved ? null : penalty.pointsDeducted,
        pointsAwarded,
        pointsIfSolved: solved ? pointsAwarded : penalty.awardedPoints,

        ...(unlocked
          ? { description: challenge.description }
          : {}),

        isSolved: solved,
        isUnlocked: unlocked,
        canAttempt: unlocked && !solved
      }
    })
  }
}
