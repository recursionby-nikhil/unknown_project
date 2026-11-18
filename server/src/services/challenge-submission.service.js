
import { prisma } from '../config/database.js'
import { getParticipantChallenges } from './challenge.service.js'
import { hashFlag, verifyFlag } from '../utils/flag.util.js'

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

  // 2. Validate event, registration and challenge progression
  const progress = await getParticipantChallenges(slug, userId)

  const challengeProgress = progress.challenges.find(
    challenge => challenge.slug === challengeSlug
  )

  if (!challengeProgress) {
    throwError('CHALLENGE_NOT_FOUND')
  }

  if (!challengeProgress.modeAvailable) {
    throwError('CHALLENGE_MODE_UNAVAILABLE')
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
        squadId: progress.squadId,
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

  // 5. Correct submissions: lock the event row to serialize
  // team membership changes and concurrent solve transactions.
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

      // Recheck registration and membership after acquiring the lock.
      const registration = await tx.eventRegistration.findUnique({
        where: {
          eventId_userId: {
            eventId: progress.eventId,
            userId
          }
        },
        select: {
          id: true,
          status: true,
          participationMode: true,
          squadMembership: {
            select: {
              squad: {
                select: {
                  id: true,
                  status: true,
                  members: {
                    select: {
                      registrationId: true
                    }
                  }
                }
              }
            }
          }
        }
      })

      if (!registration || registration.status !== 'ACTIVE') {
        throwError('REGISTRATION_REQUIRED')
      }

      const squad = registration.squadMembership?.squad ?? null

      const currentSquadId = squad?.id ?? null

      if (
        (registration.participationMode === 'TEAM' && !squad) ||
        (registration.participationMode === 'SOLO' && squad)
      ) {
        throwError('PARTICIPATION_STATE_INVALID')
      }

      if (currentSquadId !== progress.squadId) {
        throwError('PARTICIPATION_STATE_CHANGED')
      }

      if (squad && !['FORMING', 'LOCKED'].includes(squad.status)) {
        throwError('PARTICIPATION_STATE_INVALID')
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
          squadId: currentSquadId,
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

      // 6. Check whether this participant/team already solved it.
      const existingSolve = await tx.challengeSolve.findFirst({
        where: {
          eventId: progress.eventId,
          challengeId: currentChallenge.id,
          ...(squad
            ? { squadId: squad.id }
            : { soloRegistrationId: registration.id })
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

      // 7. Create the solve record.
      const solve = await tx.challengeSolve.create({
        data: {
          eventId: progress.eventId,
          challengeId: currentChallenge.id,
          soloRegistrationId: squad ? null : registration.id,
          squadId: squad?.id ?? null,
          submittedByRegistrationId: registration.id,
          pointsAwarded: currentChallenge.points
        }
      })

      // 8. Award individual points for solo participation.
      if (!squad) {
        await tx.individualReward.create({
          data: {
            eventId: progress.eventId,
            solveId: solve.id,
            registrationId: registration.id,
            points: currentChallenge.points
          }
        })

        return {
          correct: true,
          solved: true,
          alreadySolved: false,
          pointsAwarded: currentChallenge.points,
          message: 'Correct flag! Challenge solved.'
        }
      }

      // 9. Award full points to the team.
      const memberRegistrationIds = squad.members.map(
        member => member.registrationId
      )

      if (
        memberRegistrationIds.length === 0 ||
        !memberRegistrationIds.includes(registration.id)
      ) {
        throwError('PARTICIPATION_STATE_INVALID')
      }

      const individualPoints = Math.floor(
        currentChallenge.points / memberRegistrationIds.length
      )

      await tx.teamReward.create({
        data: {
          eventId: progress.eventId,
          solveId: solve.id,
          points: currentChallenge.points
        }
      })

      // Snapshot the current members and their individual rewards.
      await tx.individualReward.createMany({
        data: memberRegistrationIds.map(registrationId => ({
          eventId: progress.eventId,
          solveId: solve.id,
          registrationId,
          points: individualPoints
        }))
      })

      return {
        correct: true,
        solved: true,
        alreadySolved: false,
        pointsAwarded: currentChallenge.points,
        individualPointsAwarded: individualPoints,
        teamPointsAwarded: currentChallenge.points,
        message: 'Correct flag! Your team solved the challenge.'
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
          ...(progress.squadId
            ? { squadId: progress.squadId }
            : { soloRegistrationId: progress.registrationId })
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
