import { prisma } from '../config/database.js'
import { getParticipantChallenges } from './challenge.service.js'
import { hashFlag, verifyFlag } from '../utils/flag.util.js'
import { hintPenalty } from '../utils/scoring.util.js'

function throwError(code) {
  throw new Error(code)
}

function isUniqueConstraintError(error) {
  return error?.code === 'P2002'
}

export async function submitChallengeFlag(slug, challengeSlug, userId, flag) {
  // 1. Validate input
  if (
    typeof flag !== 'string' ||
    !flag.trim() ||
    flag.trim().length > 256
  ) {
    throwError('INVALID_FLAG')
  }

  const submittedFlag = flag.trim()
  const submittedFlagHash = hashFlag(submittedFlag)

  // 2. Validate event, individual registration and challenge progression
  const progress = await getParticipantChallenges(slug, userId)

  const challengeProgress = progress.challenges.find(
    challenge => challenge.slug === challengeSlug
  )

  if (!challengeProgress) {
    throwError('CHALLENGE_NOT_FOUND')
  }

  if (!challengeProgress.isUnlocked) {
    throwError('CHALLENGE_LOCKED')
  }

  // 3. Fetch the challenge's private flag hash
  const challenge = await prisma.challenge.findUnique({
    where: {
      eventId_slug: {
        eventId: progress.eventId,
        slug: challengeSlug
      }
    },
    select: {
      id: true,
      flagHash: true,
      points: true,
      status: true
    }
  })

  if (!challenge || challenge.status !== 'PUBLISHED') {
    throwError('CHALLENGE_NOT_FOUND')
  }

  const isCorrect = verifyFlag(
    submittedFlag,
    challenge.flagHash
  )

  // 4. Wrong submissions are recorded without storing plaintext
  if (!isCorrect) {
    await prisma.challengeSubmission.create({
      data: {
        eventId: progress.eventId,
        challengeId: challenge.id,
        registrationId: progress.registrationId,
        submittedFlagHash,
        isCorrect: false
      }
    })

    return {
      correct: false,
      solved: false,
      message: 'Incorrect flag. Keep investigating.'
    }
  }

  // 5. Correct submissions: lock the event row to serialize concurrent
  // solve transactions for this event.
  try {
    return await prisma.$transaction(async tx => {
      await tx.$queryRaw`
        SELECT "id"
        FROM "Event"
        WHERE "id" = ${progress.eventId}
        FOR UPDATE
      `

      const event = await tx.event.findUnique({
        where: { id: progress.eventId },
        select: { status: true }
      })

      if (!event || event.status !== 'LIVE') {
        throwError('EVENT_NOT_LIVE')
      }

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
        throwError('REGISTRATION_REQUIRED')
      }

      // Ensure the challenge is still published and verify against
      // its current stored hash.
      const currentChallenge = await tx.challenge.findUnique({
        where: {
          eventId_slug: {
            eventId: progress.eventId,
            slug: challengeSlug
          }
        },
        select: {
          id: true,
          flagHash: true,
          points: true,
          status: true
        }
      })

      if (
        !currentChallenge ||
        currentChallenge.status !== 'PUBLISHED'
      ) {
        throwError('CHALLENGE_NOT_FOUND')
      }

      const currentlyCorrect = verifyFlag(
        submittedFlag,
        currentChallenge.flagHash
      )

      // Record the attempt inside the transaction.
      await tx.challengeSubmission.create({
        data: {
          eventId: progress.eventId,
          challengeId: currentChallenge.id,
          registrationId: registration.id,
          submittedFlagHash,
          isCorrect: currentlyCorrect
        }
      })

      if (!currentlyCorrect) {
        return {
          correct: false,
          solved: false,
          message: 'Incorrect flag. Keep investigating.'
        }
      }

      // 6. Check whether this individual already solved it.
      const existingSolve = await tx.challengeSolve.findFirst({
        where: {
          eventId: progress.eventId,
          challengeId: currentChallenge.id,
          registrationId: registration.id
        },
        select: {
          id: true
        }
      })

      if (existingSolve) {
        return {
          correct: true,
          solved: true,
          alreadySolved: true,
          message: 'This challenge has already been solved.'
        }
      }

      // 7. Apply the hint penalty to this individual's unlocks.
      const unlockedHints = await tx.hintUnlock.findMany({
        where: {
          eventId: progress.eventId,
          registrationId: registration.id,
          hint: { challengeId: currentChallenge.id }
        },
        select: { hintId: true },
        distinct: ['hintId']
      })

      const hintsUsed = unlockedHints.length
      const {
        pointsPerHint,
        pointsDeducted,
        awardedPoints
      } = hintPenalty(currentChallenge.points, hintsUsed)

      // 8. Create the individual solve record.
      const solve = await tx.challengeSolve.create({
        data: {
          eventId: progress.eventId,
          challengeId: currentChallenge.id,
          registrationId: registration.id,
          pointsAwarded: awardedPoints
        }
      })

      // 9. Award individual points.
      await tx.individualReward.create({
        data: {
          eventId: progress.eventId,
          solveId: solve.id,
          registrationId: registration.id,
          points: awardedPoints
        }
      })

      return {
        correct: true,
        solved: true,
        alreadySolved: false,
        pointsAwarded: awardedPoints,
        hintPenalty: {
          hintsUsed,
          pointsPerHint,
          pointsDeducted
        },
        message: 'Correct flag! Challenge solved.'
      }
    })
  } catch (error) {
    // Database uniqueness constraints are the final protection
    // against duplicate solves and rewards.
    if (isUniqueConstraintError(error)) {
      const existingSolve = await prisma.challengeSolve.findFirst({
        where: {
          eventId: progress.eventId,
          challengeId: challenge.id,
          registrationId: progress.registrationId
        },
        select: { id: true }
      })

      if (existingSolve) {
        return {
          correct: true,
          solved: true,
          alreadySolved: true,
          message: 'This challenge has already been solved.'
        }
      }
    }

    throw error
  }
}
