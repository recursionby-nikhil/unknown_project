
import { Router } from 'express'
import { z } from 'zod'
import rateLimit from 'express-rate-limit'
import { fileURLToPath } from 'node:url'
import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'

import { prisma } from '../config/database.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { getParticipantChallenges } from '../services/challenge.service.js'
import { submitChallengeFlag } from '../services/challenge-submission.service.js'
import {
  getChallengeHints,
  unlockChallengeHint
} from '../services/challenge-hint.service.js'

const router = Router()

const submitSchema = z.object({
  flag: z.string().trim().min(1).max(256)
})

// Flag submissions are rate limited per participant to blunt brute force.
const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: req => req.user.id,
  message: {
    error: 'Too many flag submissions. Wait a minute and try again.'
  }
})

// Challenge attachments live outside the server so they can be committed and
// reviewed with the challenge content. Each challenge may expose any number of
// files from `challenges/assets/<slug>/`. The directory listing is the allowlist:
// a request can only name a file that is actually present, so path traversal is
// impossible without a matching on-disk entry.
const ASSETS_ROOT = fileURLToPath(
  new URL('../../../challenges/assets', import.meta.url)
)
const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/
const SAFE_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

async function listChallengeFiles(slug) {
  if (!SAFE_SLUG.test(slug)) {
    return []
  }

  const directory = path.join(ASSETS_ROOT, slug)

  try {
    const entries = await readdir(directory, { withFileTypes: true })
    const files = []

    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isFile() || !SAFE_FILENAME.test(entry.name)) {
        continue
      }

      const info = await stat(path.join(directory, entry.name))
      files.push({ name: entry.name, size: info.size })
    }

    return files
  } catch (error) {
    if (error.code === 'ENOENT') {
      return []
    }

    throw error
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

    case 'PARTICIPATION_STATE_CHANGED':
      return res.status(409).json({
        error: 'Your team membership changed. Reload and try again.'
      })

    case 'CHALLENGE_NOT_FOUND':
      return res.status(404).json({ error: 'Challenge not found' })

    case 'CHALLENGE_MODE_UNAVAILABLE':
      return res.status(403).json({
        error: 'This challenge is not available in your participation mode'
      })

    case 'CHALLENGE_LOCKED':
      return res.status(403).json({
        error: 'Complete the previous challenges to unlock this one'
      })

    case 'INVALID_FLAG':
      return res.status(400).json({ error: 'A valid flag is required' })

    case 'HINT_NOT_FOUND':
      return res.status(404).json({ error: 'Hint not found' })

    case 'HINT_ORDER_VIOLATION':
      return res.status(409).json({
        error: 'Unlock the earlier hints for this challenge first'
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

    const files = await listChallengeFiles(challenge.slug)

    return res.json({
      challenge: {
        ...challenge,
        files,
        hasFile: files.length > 0,
        isSolved: challengeProgress.isSolved
      }
    })
  } catch (error) {
    return handleServiceError(error, res, next)
  }
})


// Submit a flag for an unlocked challenge
router.post(
  '/:slug/challenges/:challengeSlug/submit',
  requireAuth,
  submitLimiter,
  async (req, res, next) => {
    try {
      const parsed = submitSchema.safeParse(req.body)

      if (!parsed.success) {
        return res.status(400).json({
          error: 'A valid flag is required',
          details: parsed.error.flatten().fieldErrors
        })
      }

      const result = await submitChallengeFlag(
        req.params.slug,
        req.params.challengeSlug,
        req.user.id,
        parsed.data.flag
      )

      return res.json(result)
    } catch (error) {
      return handleServiceError(error, res, next)
    }
  }
)

// List hints. Locked hint content is never returned.
router.get(
  '/:slug/challenges/:challengeSlug/hints',
  requireAuth,
  async (req, res, next) => {
    try {
      const result = await getChallengeHints(
        req.params.slug,
        req.params.challengeSlug,
        req.user.id
      )

      return res.json(result)
    } catch (error) {
      return handleServiceError(error, res, next)
    }
  }
)

// Unlock one hint, in order. Team unlocks are shared with current members.
router.post(
  '/:slug/challenges/:challengeSlug/hints/:hintId/unlock',
  requireAuth,
  async (req, res, next) => {
    try {
      const hintId = z.string().min(1).max(64).safeParse(req.params.hintId)

      if (!hintId.success) {
        return res.status(400).json({ error: 'Invalid hint id' })
      }

      const result = await unlockChallengeHint(
        req.params.slug,
        req.params.challengeSlug,
        hintId.data,
        req.user.id
      )

      return res.json(result)
    } catch (error) {
      return handleServiceError(error, res, next)
    }
  }
)

router.get(
  '/:slug/challenges/:challengeSlug/files/:filename',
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

      // The filename must match an entry in the challenge's own asset
      // directory. Anything else, including traversal attempts, is a 404.
      const files = await listChallengeFiles(req.params.challengeSlug)
      const file = files.find(item => item.name === req.params.filename)

      if (!file) {
        return res.status(404).json({
          error: 'Challenge file not found'
        })
      }

      res.setHeader('Cache-Control', 'private, no-store')

      return res.download(
        path.join(ASSETS_ROOT, req.params.challengeSlug, file.name),
        file.name,
        (error) => {
          if (error) {
            if (res.headersSent) {
              return next(error)
            }

            return res.status(404).json({
              error: 'Challenge file could not be found'
            })
          }
        }
      )
    } catch (error) {
      return handleServiceError(error, res, next)
    }
  }
)


export default router
