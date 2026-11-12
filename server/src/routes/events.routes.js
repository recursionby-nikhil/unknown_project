
import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../config/database.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

const registrationSchema = z.object({
  rollNumber: z.string().trim().min(2).max(30),
  studyYear: z.enum(['FIRST', 'SECOND', 'THIRD', 'FOURTH'])
})

async function findOpenEvent(slug) {
  const event = await prisma.event.findUnique({
    where: { slug }
  })

  if (!event || event.status !== 'UPCOMING') {
    return null
  }

  const now = new Date()

  if (event.registrationOpensAt && now < event.registrationOpensAt) {
    return null
  }

  if (event.registrationClosesAt && now > event.registrationClosesAt) {
    return null
  }

  return event
}

// Public event details
router.get('/:slug', async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({
      where: { slug: req.params.slug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        status: true,
        registrationOpensAt: true,
        registrationClosesAt: true,
        startsAt: true,
        endsAt: true
      }
    })

    if (!event || event.status === 'DRAFT' || event.status === 'ARCHIVED') {
      return res.status(404).json({
        error: 'Event not found'
      })
    }

    return res.json({ event })
  } catch (error) {
    next(error)
  }
})

// Register for an event
router.post('/:slug/register', requireAuth, async (req, res, next) => {
  try {
    const result = registrationSchema.safeParse(req.body)

    if (!result.success) {
      return res.status(400).json({
        error: 'Invalid registration details',
        details: result.error.flatten().fieldErrors
      })
    }

    if (!req.user.emailVerifiedAt) {
      return res.status(403).json({
        error: 'Verify your email before registering'
      })
    }

    const event = await findOpenEvent(req.params.slug)

    if (!event) {
      return res.status(400).json({
        error: 'Event registration is not currently open'
      })
    }

    const { rollNumber, studyYear } = result.data

    const registration = await prisma.eventRegistration.create({
      data: {
        eventId: event.id,
        userId: req.user.id,
        rollNumber: rollNumber.trim().toUpperCase(),
        studyYear,
        participationMode: 'SOLO'
      },
      select: {
        id: true,
        rollNumber: true,
        studyYear: true,
        participationMode: true,
        status: true,
        registeredAt: true,
        event: {
          select: {
            name: true,
            slug: true
          }
        }
      }
    })

    return res.status(201).json({
      message: 'Event registration successful',
      registration
    })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'You or this roll number is already registered for this event'
      })
    }

    next(error)
  }
})

// Get the authenticated user's registration for an event
router.get('/:slug/registration', requireAuth, async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({
      where: { slug: req.params.slug },
      select: { id: true }
    })

    if (!event) {
      return res.status(404).json({
        error: 'Event not found'
      })
    }

    const registration = await prisma.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: req.user.id
        }
      },
      select: {
        id: true,
        rollNumber: true,
        studyYear: true,
        participationMode: true,
        status: true,
        registeredAt: true
      }
    })

    if (!registration) {
      return res.status(404).json({
        error: 'You are not registered for this event'
      })
    }

    return res.json({ registration })
  } catch (error) {
    next(error)
  }
})

export default router
