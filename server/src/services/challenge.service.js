
import { prisma } from '../config/database.js'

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
      status: true,
      participationMode: true,
      squadMembership: {
        select: {
          squad: {
            select: {
              id: true,
              status: true
            }
          }
        }
      }
    }
  })

  if (!registration || registration.status !== 'ACTIVE') {
    throw new Error('REGISTRATION_REQUIRED')
  }

  const squad = registration.squadMembership?.squad ?? null

  // Verify registration and membership consistency.
  if (
    (registration.participationMode === 'TEAM' && !squad) ||
    (registration.participationMode === 'SOLO' && squad)
  ) {
    throw new Error('PARTICIPATION_STATE_INVALID')
  }

  // Disbanded squads cannot participate.
  if (squad && !['FORMING', 'LOCKED'].includes(squad.status)) {
    throw new Error('PARTICIPATION_STATE_INVALID')
  }

  const isTeam = Boolean(squad)
  const currentMode = isTeam ? 'TEAM' : 'SOLO'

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
      mode: true,
      points: true,
      sortOrder: true,
      isOptional: true
    }
  })

  const solves = await prisma.challengeSolve.findMany({
    where: {
      eventId: event.id,
      ...(isTeam
        ? { squadId: squad.id }
        : { soloRegistrationId: registration.id })
    },
    select: {
      challengeId: true
    }
  })

  const solvedIds = new Set(
    solves.map(solve => solve.challengeId)
  )

  const relevantMainChallenges = challenges.filter(
    challenge =>
      !challenge.isOptional &&
      (challenge.mode === 'BOTH' || challenge.mode === currentMode)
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
    participationMode: currentMode,
    squadId: squad?.id ?? null,

    
challenges: challenges.map(challenge => {
    const modeAvailable =
      challenge.mode === 'BOTH' || challenge.mode === currentMode

    const solved = solvedIds.has(challenge.id)

    const unlocked = challenge.isOptional
      ? true
      : mainProgress.get(challenge.id) ?? false

    return {
      id: challenge.id,
      title: challenge.title,
      slug: challenge.slug,
      category: challenge.category,
      difficulty: challenge.difficulty,
      mode: challenge.mode,
      points: challenge.points,
      sortOrder: challenge.sortOrder,
      isOptional: challenge.isOptional,

      ...(unlocked && modeAvailable
        ? { description: challenge.description }
        : {}),

      isSolved: solved,
      isUnlocked: unlocked,
      modeAvailable,
      canAttempt: modeAvailable && unlocked && !solved
    }
  })


  }
}
