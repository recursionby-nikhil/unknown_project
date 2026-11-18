
import 'dotenv/config'
import { prisma } from '../src/config/database.js'
import { hashFlag } from '../src/utils/flag.util.js'

const EVENT_SLUG = 'project-unknown-2026'
const FLAG = process.env.FLAG_VALUE

const hints = [
  {
    orderNumber: 1,
    content:
      'Joining parted QR at corners reveals something.'
  },
  {
    orderNumber: 2,
    content:
      "Stuck at passphrase? Find it in the given location."
  },
  {
    orderNumber: 3,
    content:
      "Use Steghide tool to extract the file. Passphrase is in that street-view qr and starts with the letter T"
  }
]

async function main() {
  if (!FLAG) {
    throw new Error('FLAG_VALUE is missing. Set it temporarily in your terminal.')
  }

  const flagHash = hashFlag(FLAG)

  const event = await prisma.event.findUnique({
    where: { slug: EVENT_SLUG },
    select: { id: true, name: true }
  })

  if (!event) {
    throw new Error(`Event not found: ${EVENT_SLUG}`)
  }

  const existing = await prisma.challenge.findUnique({
    where: {
      eventId_slug: {
        eventId: event.id,
        slug: 'challenge-1'
      }
    }
  })

  if (existing) {
    throw new Error(
      'Challenge 1 already exists. No changes were made.'
    )
  }

  const challenge = await prisma.$transaction(async (tx) => {
    const created = await tx.challenge.create({
      data: {
        eventId: event.id,
        title: 'The Forgotten Document',
        slug: 'challenge-1',
        description: `An old document was recovered from an abandoned directory in the system.

At first glance, it appears to be an ordinary image. But something about it suggests that there's more to discover.

A strange element within the document might lead you somewhere unexpected.

"The truth isn't always in what you see. Sometimes, it's hidden in what you overlook."

Your task: Investigate the recovered document and uncover the concealed information.

Recovered file: document.jpg`,
        category: 'Investigation',
        difficulty: 'BEGINNER',
        mode: 'BOTH',
        status: 'DRAFT',
        isOptional: false,
        points: 100,
        sortOrder: 1,
        flagHash
      }
    })

    await tx.challengeHint.createMany({
      data: hints.map((hint) => ({
        eventId: event.id,
        challengeId: created.id,
        ...hint
      }))
    })

    return created
  })

  console.log('Challenge created successfully.')
  console.log({
    event: event.name,
    title: challenge.title,
    slug: challenge.slug,
    points: challenge.points,
    status: challenge.status,
    hints: hints.length
  })
}

main()
  .catch((error) => {
    console.error('Failed to create challenge:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
