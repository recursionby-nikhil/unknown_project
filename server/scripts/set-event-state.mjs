// Switch the real event between a rehearsal state and a fresh public state.
//
//   node scripts/set-event-state.mjs status   # inspect current state
//   node scripts/set-event-state.mjs live     # event LIVE, challenges PUBLISHED
//   node scripts/set-event-state.mjs open     # event UPCOMING, challenges DRAFT
//   node scripts/set-event-state.mjs reset-progress --yes
//
// `open` is the pre-event state: registration works, challenges are hidden.
// `live` is for rehearsals and the real run: challenges become playable.
// Neither command deletes accounts, registrations, teams or solves, so you
// can flip back and forth freely. Use reset-progress to clear dry-run
// attempts before opening to real players.

import 'dotenv/config'
import { prisma } from '../src/config/database.js'

const EVENT_SLUG = process.env.EVENT_SLUG || 'project-unknown-2026'

async function getEvent() {
  const event = await prisma.event.findUnique({
    where: { slug: EVENT_SLUG },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      _count: {
        select: {
          registrations: true,
          squads: true,
          challenges: true
        }
      }
    }
  })

  if (!event) {
    throw new Error(`Event not found: ${EVENT_SLUG}`)
  }

  return event
}

async function printStatus() {
  const event = await getEvent()

  const challenges = await prisma.challenge.findMany({
    where: { eventId: event.id },
    orderBy: { sortOrder: 'asc' },
    select: { slug: true, title: true, status: true, points: true }
  })

  const [solves, submissions, hintUnlocks] = await Promise.all([
    prisma.challengeSolve.count({ where: { eventId: event.id } }),
    prisma.challengeSubmission.count({ where: { eventId: event.id } }),
    prisma.hintUnlock.count({ where: { eventId: event.id } })
  ])

  console.log(`\n${event.name} (${event.slug})`)
  console.log(`  event status : ${event.status}`)
  console.log(`  registrations: ${event._count.registrations}`)
  console.log(`  teams        : ${event._count.squads}`)
  console.log(`  solves       : ${solves}`)
  console.log(`  submissions  : ${submissions}`)
  console.log(`  hint unlocks : ${hintUnlocks}`)
  console.log('  challenges:')

  for (const challenge of challenges) {
    console.log(
      `    ${challenge.status.padEnd(9)} ${challenge.slug} — ` +
      `${challenge.title} (${challenge.points} pts)`
    )
  }

  console.log('')
}

async function main() {
  const action = process.argv[2] || 'status'

  if (action === 'status') {
    return printStatus()
  }

  if (action === 'live') {
    const event = await getEvent()

    await prisma.$transaction(async tx => {
      await tx.event.update({
        where: { id: event.id },
        data: { status: 'LIVE' }
      })

      await tx.challenge.updateMany({
        where: { eventId: event.id, status: 'DRAFT' },
        data: { status: 'PUBLISHED', publishedAt: new Date() }
      })
    })

    console.log(`Event ${EVENT_SLUG} is now LIVE with published challenges.`)
    return printStatus()
  }

  if (action === 'open') {
    const event = await getEvent()

    await prisma.$transaction(async tx => {
      await tx.challenge.updateMany({
        where: { eventId: event.id },
        data: { status: 'DRAFT', publishedAt: null }
      })

      await tx.event.update({
        where: { id: event.id },
        data: { status: 'UPCOMING' }
      })
    })

    console.log(
      `Event ${EVENT_SLUG} is back to UPCOMING (registration open, ` +
      'challenges hidden).'
    )
    return printStatus()
  }

  if (action === 'reset-progress') {
    if (!process.argv.includes('--yes')) {
      throw new Error(
        'reset-progress deletes solves, rewards, submissions and hint ' +
        'unlocks. Re-run with --yes to confirm.'
      )
    }

    const event = await getEvent()

    const result = await prisma.$transaction(async tx => {
      const individualRewards = await tx.individualReward.deleteMany({
        where: { eventId: event.id }
      })
      const teamRewards = await tx.teamReward.deleteMany({
        where: { eventId: event.id }
      })
      const solves = await tx.challengeSolve.deleteMany({
        where: { eventId: event.id }
      })
      const submissions = await tx.challengeSubmission.deleteMany({
        where: { eventId: event.id }
      })
      const unlocks = await tx.hintUnlock.deleteMany({
        where: { eventId: event.id }
      })

      return {
        individualRewards: individualRewards.count,
        teamRewards: teamRewards.count,
        solves: solves.count,
        submissions: submissions.count,
        hintUnlocks: unlocks.count
      }
    })

    console.log('Progress reset:', result)
    return printStatus()
  }

  throw new Error(`Unknown action: ${action}`)
}

main()
  .catch(error => {
    console.error('Event state error:', error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
