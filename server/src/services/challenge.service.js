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

  const solves = await prisma.challengeSolve.findMany({
    where: {
      eventId: event.id,
      registrationId: registration.id
    },
    select: {
      challengeId: true
    }
  })

  const solvedIds = new Set(
    solves.map(solve => solve.challengeId)
  )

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

    challenges: challenges.map(challenge => {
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
        points: challenge.points,
        sortOrder: challenge.sortOrder,
        isOptional: challenge.isOptional,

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
