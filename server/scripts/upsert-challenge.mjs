// Create or update one challenge (and its hints) from a definition module.
//
//   node scripts/upsert-challenge.mjs scripts/challenges/challenge-2.mjs
//   node scripts/upsert-challenge.mjs scripts/challenges/challenge-2.mjs --publish
//   node scripts/upsert-challenge.mjs scripts/challenges/challenge-2.mjs --draft
//
// Safe to re-run: the challenge is upserted by (eventId, slug) and hints are
// upserted by (challengeId, orderNumber). The plaintext flag is read from the
// environment named in the definition and is only ever stored as an HMAC.

import 'dotenv/config'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { prisma } from '../src/config/database.js'
import { hashFlag } from '../src/utils/flag.util.js'

const EVENT_SLUG = process.env.EVENT_SLUG || 'project-unknown-2026'
const MAX_HINTS = 3

const args = process.argv.slice(2)
const definitionArg = args.find(arg => !arg.startsWith('--'))
const requestedStatus = args.includes('--publish')
  ? 'PUBLISHED'
  : args.includes('--draft')
    ? 'DRAFT'
    : null

function fail(message) {
  throw new Error(message)
}

function validate(definition) {
  const required = [
    'slug',
    'title',
    'description',
    'category',
    'difficulty',
    'mode',
    'points',
    'sortOrder',
    'flagEnv'
  ]

  for (const key of required) {
    if (definition[key] === undefined || definition[key] === '') {
      fail(`Definition is missing "${key}"`)
    }
  }

  if (!Number.isInteger(definition.points) || definition.points <= 0) {
    fail('points must be a positive integer')
  }

  if (!Array.isArray(definition.hints) || definition.hints.length > MAX_HINTS) {
    fail(`hints must be an array of at most ${MAX_HINTS} entries`)
  }

  for (const [index, hint] of definition.hints.entries()) {
    if (typeof hint !== 'string' || !hint.trim()) {
      fail(`hint ${index + 1} must be a non-empty string`)
    }
  }
}

async function main() {
  if (!definitionArg) {
    fail(
      'Usage: node scripts/upsert-challenge.mjs ' +
      'scripts/challenges/<name>.mjs [--publish|--draft]'
    )
  }

  const moduleUrl = pathToFileURL(path.resolve(definitionArg)).href
  const { default: definition } = await import(moduleUrl)

  validate(definition)

  const event = await prisma.event.findUnique({
    where: { slug: EVENT_SLUG },
    select: { id: true, name: true, status: true }
  })

  if (!event) {
    fail(`Event not found: ${EVENT_SLUG}`)
  }

  const plaintextFlag = process.env[definition.flagEnv]

  if (!plaintextFlag) {
    fail(
      `${definition.flagEnv} is not set. Export the plaintext flag for ` +
      'this run; it is never stored anywhere else.'
    )
  }

  const status =
    requestedStatus || definition.status || 'DRAFT'
  const flagHash = hashFlag(plaintextFlag)

  const existing = await prisma.challenge.findUnique({
    where: { eventId_slug: { eventId: event.id, slug: definition.slug } },
    select: { id: true, publishedAt: true, status: true }
  })

  const data = {
    title: definition.title,
    description: definition.description,
    category: definition.category,
    difficulty: definition.difficulty,
    mode: definition.mode,
    isOptional: Boolean(definition.isOptional),
    points: definition.points,
    sortOrder: definition.sortOrder,
    flagHash,
    status,
    publishedAt:
      status === 'PUBLISHED'
        ? existing?.publishedAt ?? new Date()
        : null
  }

  const challenge = await prisma.$transaction(async tx => {
    const saved = await tx.challenge.upsert({
      where: {
        eventId_slug: { eventId: event.id, slug: definition.slug }
      },
      create: { eventId: event.id, slug: definition.slug, ...data },
      update: data
    })

    for (const [index, hint] of definition.hints.entries()) {
      await tx.challengeHint.upsert({
        where: {
          challengeId_orderNumber: {
            challengeId: saved.id,
            orderNumber: index + 1
          }
        },
        create: {
          eventId: event.id,
          challengeId: saved.id,
          orderNumber: index + 1,
          content: hint
        },
        update: { content: hint }
      })
    }

    const extras = await tx.challengeHint.findMany({
      where: {
        challengeId: saved.id,
        orderNumber: { gt: definition.hints.length }
      },
      select: { id: true, orderNumber: true }
    })

    for (const extra of extras) {
      const unlocks = await tx.hintUnlock.count({
        where: { hintId: extra.id }
      })

      if (unlocks > 0) {
        console.warn(
          `Keeping hint ${extra.orderNumber}: it already has ${unlocks} unlock(s)`
        )
      } else {
        await tx.challengeHint.delete({ where: { id: extra.id } })
      }
    }

    return saved
  })

  console.log(`\n${existing ? 'Updated' : 'Created'} ${challenge.slug}`)
  console.log(`  title     : ${challenge.title}`)
  console.log(`  status    : ${challenge.status}`)
  console.log(`  mode      : ${challenge.mode}`)
  console.log(`  points    : ${challenge.points}`)
  console.log(`  sortOrder : ${challenge.sortOrder}`)
  console.log(`  hints     : ${definition.hints.length}`)
  console.log(`  event     : ${event.name} (${event.status})`)

  if (event.status === 'LIVE' && challenge.status === 'PUBLISHED') {
    console.log(
      '  note      : the event is LIVE — this challenge is playable now'
    )
  }
}

main()
  .catch(error => {
    console.error('Challenge seed failed:', error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
