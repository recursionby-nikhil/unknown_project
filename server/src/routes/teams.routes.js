
import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'

import { prisma } from '../config/database.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

const MAX_TEAM_SIZE = 4

const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(30)
})

const joinTeamSchema = z.object({
  inviteCode: z.string().trim().min(8).max(40)
})

async function getEventBySlug(slug) {
  return prisma.event.findUnique({
    where: { slug },
    select: { id: true, slug: true, name: true }
  })
}

// All membership mutations for an event must acquire this lock first.
async function lockEvent(tx, eventId) {
  const rows = await tx.$queryRaw`
    SELECT "id"
    FROM "Event"
    WHERE "id" = ${eventId}
    FOR UPDATE
  `

  if (rows.length === 0) {
    throw new Error('EVENT_NOT_FOUND')
  }

  const event = await tx.event.findUnique({
    where: { id: eventId },
    select: { id: true, status: true }
  })

  if (!event || !['UPCOMING', 'LIVE'].includes(event.status)) {
    throw new Error('TEAM_CHANGES_CLOSED')
  }

  return event
}

async function getRegistration(tx, eventId, userId) {
  const registration = await tx.eventRegistration.findUnique({
    where: {
      eventId_userId: { eventId, userId }
    }
  })

  if (!registration || registration.status !== 'ACTIVE') {
    throw new Error('REGISTRATION_REQUIRED')
  }

  return registration
}

function createInviteCode() {
  return randomBytes(9).toString('base64url')
}

function handleTeamError(error, res, next) {
  const errors = {
    EVENT_NOT_FOUND: [404, 'Event not found'],
    TEAM_CHANGES_CLOSED: [400, 'Team changes are not allowed for this event right now'],
    REGISTRATION_REQUIRED: [403, 'An active event registration is required'],
    TEAM_NOT_FOUND: [404, 'Team not found or no longer accepting members'],
    TEAM_FULL: [409, 'This team already has the maximum of 4 members'],
    ALREADY_IN_TEAM: [409, 'You are already a member of this team'],
    NOT_IN_TEAM: [409, 'You are not currently in a team']
  }

  const known = errors[error.message]

  if (known) {
    return res.status(known[0]).json({ error: known[1] })
  }

  if (error.code === 'P2002') {
    return res.status(409).json({
      error: 'A team with this name already exists in this event'
    })
  }

  return next(error)
}

// Create a team. The creator automatically becomes its first member.
router.post('/:slug/teams', requireAuth, async (req, res, next) => {
  try {
    if (!req.user.emailVerifiedAt) {
      return res.status(403).json({
        error: 'Verify your email before creating a team'
      })
    }

    const parsed = createTeamSchema.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid team name',
        details: parsed.error.flatten().fieldErrors
      })
    }

    const event = await getEventBySlug(req.params.slug)

    if (!event) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const team = await prisma.$transaction(async (tx) => {
      await lockEvent(tx, event.id)

      const registration = await getRegistration(
        tx,
        event.id,
        req.user.id
      )

      const existingMembership = await tx.squadMember.findUnique({
        where: { registrationId: registration.id }
      })

      if (existingMembership) {
        throw new Error('ALREADY_IN_TEAM')
      }

      const squad = await tx.squad.create({
        data: {
          eventId: event.id,
          name: parsed.data.name,
          inviteCode: createInviteCode(),
          createdByUserId: req.user.id,
          createdByRegistrationId: registration.id,
          status: 'FORMING'
        }
      })

      await tx.squadMember.create({
        data: {
          squadId: squad.id,
          registrationId: registration.id,
          eventId: event.id
        }
      })

      await tx.eventRegistration.update({
        where: { id: registration.id },
        data: { participationMode: 'TEAM' }
      })

      await tx.teamChange.create({
        data: {
          eventId: event.id,
          registrationId: registration.id,
          toSquadId: squad.id,
          type: 'JOINED'
        }
      })

      return squad
    })

    return res.status(201).json({
      message: 'Team created successfully',
      team: {
        id: team.id,
        name: team.name,
        inviteCode: team.inviteCode,
        status: team.status
      }
    })
  } catch (error) {
    handleTeamError(error, res, next)
  }
})

// Join a team, or switch from the current team to another one.
router.post('/:slug/teams/join', requireAuth, async (req, res, next) => {
  try {
    if (!req.user.emailVerifiedAt) {
      return res.status(403).json({
        error: 'Verify your email before joining a team'
      })
    }

    const parsed = joinTeamSchema.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid invite code',
        details: parsed.error.flatten().fieldErrors
      })
    }

    const event = await getEventBySlug(req.params.slug)

    if (!event) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const result = await prisma.$transaction(async (tx) => {
      await lockEvent(tx, event.id)

      const registration = await getRegistration(
        tx,
        event.id,
        req.user.id
      )

      const targetTeam = await tx.squad.findUnique({
        where: { inviteCode: parsed.data.inviteCode },
        include: {
          _count: { select: { members: true } }
        }
      })

      if (
        !targetTeam ||
        targetTeam.eventId !== event.id ||
        targetTeam.status !== 'FORMING'
      ) {
        throw new Error('TEAM_NOT_FOUND')
      }

      const currentMembership = await tx.squadMember.findUnique({
        where: { registrationId: registration.id },
        include: { squad: true }
      })

      if (currentMembership?.squadId === targetTeam.id) {
        throw new Error('ALREADY_IN_TEAM')
      }

      if (targetTeam._count.members >= MAX_TEAM_SIZE) {
        throw new Error('TEAM_FULL')
      }

      if (currentMembership) {
        await tx.squadMember.delete({
          where: { id: currentMembership.id }
        })

        const remainingMembers = await tx.squadMember.count({
          where: { squadId: currentMembership.squadId }
        })

        if (remainingMembers === 0) {
          await tx.squad.update({
            where: { id: currentMembership.squadId },
            data: { status: 'DISBANDED' }
          })
        }
      }

      await tx.squadMember.create({
        data: {
          squadId: targetTeam.id,
          registrationId: registration.id,
          eventId: event.id
        }
      })

      await tx.eventRegistration.update({
        where: { id: registration.id },
        data: { participationMode: 'TEAM' }
      })

      await tx.teamChange.create({
        data: {
          eventId: event.id,
          registrationId: registration.id,
          fromSquadId: currentMembership?.squadId ?? null,
          toSquadId: targetTeam.id,
          type: currentMembership ? 'SWITCHED' : 'JOINED'
        }
      })

      return {
        teamId: targetTeam.id,
        teamName: targetTeam.name,
        switched: Boolean(currentMembership)
      }
    })

    return res.json({
      message: result.switched
        ? 'Team switched successfully'
        : 'Joined team successfully',
      team: {
        id: result.teamId,
        name: result.teamName
      }
    })
  } catch (error) {
    handleTeamError(error, res, next)
  }
})

// Leave the current team.
router.post('/:slug/teams/leave', requireAuth, async (req, res, next) => {
  try {
    const event = await getEventBySlug(req.params.slug)

    if (!event) {
      return res.status(404).json({ error: 'Event not found' })
    }

    await prisma.$transaction(async (tx) => {
      await lockEvent(tx, event.id)

      const registration = await getRegistration(
        tx,
        event.id,
        req.user.id
      )

      const membership = await tx.squadMember.findUnique({
        where: { registrationId: registration.id }
      })

      if (!membership) {
        throw new Error('NOT_IN_TEAM')
      }

      await tx.squadMember.delete({
        where: { id: membership.id }
      })

      const remainingMembers = await tx.squadMember.count({
        where: { squadId: membership.squadId }
      })

      if (remainingMembers === 0) {
        await tx.squad.update({
          where: { id: membership.squadId },
          data: { status: 'DISBANDED' }
        })
      }

      await tx.eventRegistration.update({
        where: { id: registration.id },
        data: { participationMode: 'SOLO' }
      })

      await tx.teamChange.create({
        data: {
          eventId: event.id,
          registrationId: registration.id,
          fromSquadId: membership.squadId,
          type: 'LEFT'
        }
      })
    })

    return res.json({
      message: 'You have left the team successfully'
    })
  } catch (error) {
    handleTeamError(error, res, next)
  }
})

// Get the authenticated participant's current team.
router.get('/:slug/teams/me', requireAuth, async (req, res, next) => {
  try {
    const event = await getEventBySlug(req.params.slug)

    if (!event) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const registration = await prisma.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: req.user.id
        }
      }
    })

    if (!registration || registration.status !== 'ACTIVE') {
      return res.status(403).json({
        error: 'An active event registration is required'
      })
    }

    const membership = await prisma.squadMember.findUnique({
      where: { registrationId: registration.id },
      include: {
        squad: {
          include: {
            members: {
              orderBy: { joinedAt: 'asc' },
              include: {
                registration: {
                  select: {
                    studyYear: true,
                    user: {
                      select: {
                        id: true,
                        fullName: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!membership) {
      return res.json({
        participationMode: 'SOLO',
        team: null
      })
    }

    const { squad } = membership

    return res.json({
      participationMode: 'TEAM',
      team: {
        id: squad.id,
        name: squad.name,
        inviteCode: squad.inviteCode,
        status: squad.status,
        memberCount: squad.members.length,
        maxMembers: MAX_TEAM_SIZE,
        members: squad.members.map((member) => ({
          userId: member.registration.user.id,
          fullName: member.registration.user.fullName,
          studyYear: member.registration.studyYear,
          joinedAt: member.joinedAt
        }))
      }
    })
  } catch (error) {
    next(error)
  }
})

export default router
