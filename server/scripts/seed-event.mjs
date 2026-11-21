// Create the event the frontend and challenge routes expect.
//
//   node scripts/seed-event.mjs
//
// Safe to re-run: the event is upserted by slug and existing state is kept.

import 'dotenv/config'
import { prisma } from '../src/config/database.js'

const EVENT_SLUG = process.env.EVENT_SLUG || 'project-unknown-2026'

async function main() {
  const event = await prisma.event.upsert({
    where: { slug: EVENT_SLUG },
    update: {},
    create: {
      name: 'PROJECT UNKNOWN 2026',
      slug: EVENT_SLUG,
      description:
        'Seven connected investigations. One abandoned operation. ' +
        'Recover the records before they disappear.',
      status: 'UPCOMING'
    },
    select: {
      name: true,
      slug: true,
      status: true
    }
  })

  console.log(`\nEvent ready: ${event.name}`)
  console.log(`  slug   : ${event.slug}`)
  console.log(`  status : ${event.status}`)
  console.log('')

  if (event.status === 'UPCOMING') {
    console.log('Registration is open while the event is UPCOMING.')
    console.log('Run `node scripts/set-event-state.mjs live` to publish missions.')
  } else {
    console.log(
      `Event is ${event.status}. Run ` +
      '`node scripts/set-event-state.mjs open` to reopen registration.'
    )
  }
}

main()
  .catch(error => {
    console.error('Event seed failed:', error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
