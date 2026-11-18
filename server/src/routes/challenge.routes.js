
import { Router } from 'express'
import { prisma } from '../config/database.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { getParticipantChallenges } from '../services/challenge.service.js'
import { fileURLToPath } from 'node:url'

const router = Router()

const challengeFiles = {
  'challenge-1': {
    path: fileURLToPath(
      new URL('../../uploads/challenges/document.jpg', import.meta.url)
    ),
    filename: 'document.jpg'
  }
}

function handleServiceError(error, res, next) {
  switch (error.message) {
    case 'EVENT_NOT_FOUND':
      return res.status(404).json({ error: 'Event not found' })

    case 'EVENT_NOT_LIVE':
      return res.status(403).json({ error: 'This event is not currently live' })

    case 'REGISTRATION_REQUIRED':
      return res.status(403).json({ error: 'You are not registered for this event' })

    case 'PARTICIPATION_STATE_INVALID':
      return res.status(409).json({
    	error: 'Your participation status is inconsistent. Please contact the organizers.'
      })

    default:
      return next(error)
  }
}

// Get challenge list and progression
router.get('/:slug/challenges', requireAuth, async (req, res, next) => {
  try {
    const result = await getParticipantChallenges(
      req.params.slug,
      req.user.id
    )

    return res.json(result)
  } catch (error) {
    return handleServiceError(error, res, next)
  }
})

// Get details of one unlocked challenge
router.get('/:slug/challenges/:challengeSlug', requireAuth, async (req, res, next) => {
  try {
    const progress = await getParticipantChallenges(
      req.params.slug,
      req.user.id
    )

    const challengeProgress = progress.challenges.find(
      challenge => challenge.slug === req.params.challengeSlug
    )

    if (!challengeProgress) {
      return res.status(404).json({
        error: 'Challenge not found'
      })
    }

    if (!challengeProgress.modeAvailable) {
      return res.status(403).json({
        error: 'This challenge is not available for your participation mode'
      })
    }

    if (!challengeProgress.isUnlocked) {
      return res.status(403).json({
        error: 'This challenge is locked'
      })
    }

    const challenge = await prisma.challenge.findUnique({
      where: {
        eventId_slug: {
          eventId: progress.eventId,
          slug: req.params.challengeSlug
        }
      },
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

    if (!challenge) {
      return res.status(404).json({
        error: 'Challenge not found'
      })
    }

    return res.json({
      challenge: {
        ...challenge,
        isSolved: challengeProgress.isSolved
      }
    })
  } catch (error) {
    return handleServiceError(error, res, next)
  }
})


router.get(
  '/:slug/challenges/:challengeSlug/file',
  requireAuth,
  async (req, res, next) => {
    try {
      const progress = await getParticipantChallenges(
        req.params.slug,
        req.user.id
      )

      const challengeProgress = progress.challenges.find(
        (item) => item.slug === req.params.challengeSlug
      )

      if (!challengeProgress) {
        return res.status(404).json({
          error: 'Challenge not found'
        })
      }

      if (!challengeProgress.modeAvailable) {
        return res.status(403).json({
          error: 'This challenge is not available in your participation mode'
        })
      }

      if (!challengeProgress.isUnlocked) {
        return res.status(403).json({
          error: 'Complete the previous challenges to unlock this file'
        })
      }

      const file = challengeFiles[req.params.challengeSlug]

      if (!file) {
        return res.status(404).json({
          error: 'Challenge file not found'
        })
      }

      res.setHeader('Cache-Control', 'private, no-store')

      return res.download(file.path, file.filename, (error) => {
        if (error) {
          if (res.headersSent) {
            return next(error)
          }

          return res.status(404).json({
            error: 'Challenge file could not be found'
          })
        }
      })
    } catch (error) {
      return handleServiceError(error, res, next)
    }
  }
)


export default router
