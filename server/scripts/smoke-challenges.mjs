// Throwaway end-to-end smoke test. Creates its own event/users/challenges,
// exercises the individual-only HTTP API, then deletes everything it created.
import 'dotenv/config'
import argon2 from 'argon2'
import { prisma } from '../src/config/database.js'
import { hashFlag } from '../src/utils/flag.util.js'

const BASE = 'http://localhost:4000/api'
const tag = Math.random().toString(36).slice(2, 8)
const eventSlug = `smoke-${tag}`
const ids = { users: [] }

const out = []
function check(name, ok, extra = '') {
  out.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` :: ${extra}` : ''}`)
  if (!ok) process.exitCode = 1
}

async function call(method, path, { cookie, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { cookie } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  })
  const text = await res.text()
  let data = null
  try { data = JSON.parse(text) } catch { data = text }
  return { status: res.status, data, cookie: res.headers.getSetCookie?.()[0]?.split(';')[0] }
}

async function makeUser(label) {
  const user = await prisma.user.create({
    data: {
      email: `smoke-${tag}-${label}@example.test`,
      fullName: `Smoke ${label}`,
      passwordHash: await argon2.hash('SmokeTestPass123!', { type: argon2.argon2id }),
      emailVerifiedAt: new Date()
    },
    select: { id: true, email: true }
  })
  ids.users.push(user.id)
  const login = await call('POST', '/auth/login', {
    body: { email: user.email, password: 'SmokeTestPass123!' }
  })
  if (login.status !== 200) throw new Error(`login failed ${label}: ${login.status}`)
  return { ...user, cookie: login.cookie }
}

async function main() {
  const event = await prisma.event.create({
    data: { name: `Smoke ${tag}`, slug: eventSlug, status: 'UPCOMING' }
  })

  const alice = await makeUser('alice')
  const bob = await makeUser('bob')

  for (const [user, roll] of [[alice, 'S1'], [bob, 'S2']]) {
    const r = await call('POST', `/events/${eventSlug}/register`, {
      cookie: user.cookie,
      body: { rollNumber: `${roll}${tag}`, studyYear: 'FIRST' }
    })
    if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.data)}`)
    check(`individual registration ${roll}`, r.data.registration?.participationMode === undefined)
  }

  await prisma.event.update({ where: { id: event.id }, data: { status: 'LIVE' } })

  const firstChallenge = await prisma.challenge.create({
    data: {
      eventId: event.id, title: 'Smoke First', slug: 'smoke-first',
      description: 'first description', category: 'Test',
      status: 'PUBLISHED', points: 100, sortOrder: 1,
      flagHash: hashFlag('individual_flag_1')
    }
  })
  const secondChallenge = await prisma.challenge.create({
    data: {
      eventId: event.id, title: 'Smoke Second', slug: 'smoke-second',
      description: 'second description', category: 'Test',
      status: 'PUBLISHED', points: 100, sortOrder: 2,
      flagHash: hashFlag('individual_flag_2')
    }
  })
  const hints = {}
  for (const ch of [firstChallenge, secondChallenge]) {
    hints[ch.slug] = []
    for (const n of [1, 2, 3]) {
      hints[ch.slug].push(await prisma.challengeHint.create({
        data: { eventId: event.id, challengeId: ch.id, orderNumber: n, content: `Hint ${n} for ${ch.slug}` }
      }))
    }
  }

  // ---- participant list and progression ----
  const list = await call('GET', `/events/${eventSlug}/challenges`, { cookie: alice.cookie })
  check('participant sees list', list.status === 200)
  check('list exposes individual registration', typeof list.data.registrationId === 'string')
  check('no participation mode in list', list.data.participationMode === undefined)

  const firstItem = list.data.challenges.find(c => c.slug === 'smoke-first')
  const secondItem = list.data.challenges.find(c => c.slug === 'smoke-second')
  check('first challenge unlocked', firstItem?.isUnlocked === true && firstItem?.isSolved === false)
  check('second challenge locked sequentially', secondItem?.isUnlocked === false)
  check('no challenge mode in list', firstItem?.mode === undefined && firstItem?.modeAvailable === undefined)
  check('unlocked description exposed', typeof firstItem?.description === 'string')
  check('locked description hidden', secondItem?.description === undefined)

  const detail = await call('GET', `/events/${eventSlug}/challenges/smoke-first`, { cookie: alice.cookie })
  check('detail shape', detail.status === 200 && detail.data.challenge.hasFile === false && typeof detail.data.challenge.description === 'string')
  check('no challenge mode in detail', detail.data.challenge.mode === undefined)

  const lockedDetail = await call('GET', `/events/${eventSlug}/challenges/smoke-second`, { cookie: alice.cookie })
  check('locked challenge detail blocked', lockedDetail.status === 403, String(lockedDetail.status))

  // ---- hints ----
  const h0 = await call('GET', `/events/${eventSlug}/challenges/smoke-first/hints`, { cookie: alice.cookie })
  check('hints listed', h0.status === 200 && h0.data.hints.length === 3)
  check('locked content hidden', h0.data.hints.every(h => h.content === undefined))
  check('first hint is next', h0.data.hints[0].isNext === true && h0.data.hints[1].isNext === false)

  const hSkip = await call('POST', `/events/${eventSlug}/challenges/smoke-first/hints/${hints['smoke-first'][1].id}/unlock`, { cookie: alice.cookie })
  check('out-of-order unlock rejected', hSkip.status === 409, String(hSkip.status))

  const h1 = await call('POST', `/events/${eventSlug}/challenges/smoke-first/hints/${hints['smoke-first'][0].id}/unlock`, { cookie: alice.cookie })
  check('hint 1 unlock', h1.status === 200 && h1.data.hint.content === 'Hint 1 for smoke-first')
  const h1again = await call('POST', `/events/${eventSlug}/challenges/smoke-first/hints/${hints['smoke-first'][0].id}/unlock`, { cookie: alice.cookie })
  check('hint unlock idempotent', h1again.status === 200)
  const h0b = await call('GET', `/events/${eventSlug}/challenges/smoke-first/hints`, { cookie: alice.cookie })
  check('only unlocked content shown', h0b.data.hints[0].content === 'Hint 1 for smoke-first' && h0b.data.hints[1].content === undefined)
  check('next hint advances', h0b.data.hints[1].isNext === true)
  check('hint cost is exposed', h0b.data.pointsPerHint === 10 && h0b.data.hintsUnlocked === 1, JSON.stringify(h0b.data))
  check('projected award after one hint', h0b.data.pointsIfSolved === 90 && h0b.data.basePoints === 100)

  await call('POST', `/events/${eventSlug}/challenges/smoke-first/hints/${hints['smoke-first'][1].id}/unlock`, { cookie: alice.cookie })
  await call('POST', `/events/${eventSlug}/challenges/smoke-first/hints/${hints['smoke-first'][2].id}/unlock`, { cookie: alice.cookie })
  const h0c = await call('GET', `/events/${eventSlug}/challenges/smoke-first/hints`, { cookie: alice.cookie })
  check('three hints cost 30%', h0c.data.hintsUnlocked === 3 && h0c.data.pointsDeducted === 30 && h0c.data.pointsIfSolved === 70)

  // Hints belong to Alice only.
  const bobHints = await call('GET', `/events/${eventSlug}/challenges/smoke-first/hints`, { cookie: bob.cookie })
  check('hints are not shared between participants', bobHints.data.hintsUnlocked === 0 && bobHints.data.hints.every(h => h.content === undefined))

  // ---- flag submission ----
  const wrong = await call('POST', `/events/${eventSlug}/challenges/smoke-first/submit`, { cookie: alice.cookie, body: { flag: 'nope' } })
  check('wrong flag', wrong.status === 200 && wrong.data.correct === false && wrong.data.solved === false)

  const right = await call('POST', `/events/${eventSlug}/challenges/smoke-first/submit`, { cookie: alice.cookie, body: { flag: '  individual_flag_1  ' } })
  check('individual solve applies the hint penalty', right.status === 200 && right.data.correct === true && right.data.pointsAwarded === 70,
    JSON.stringify(right.data))
  check('hint penalty is reported', right.data.hintPenalty?.hintsUsed === 3 && right.data.hintPenalty?.pointsDeducted === 30,
    JSON.stringify(right.data.hintPenalty))

  const again = await call('POST', `/events/${eventSlug}/challenges/smoke-first/submit`, { cookie: alice.cookie, body: { flag: 'individual_flag_1' } })
  check('duplicate solve not re-awarded', again.data.alreadySolved === true)

  const badFlag = await call('POST', `/events/${eventSlug}/challenges/smoke-first/submit`, { cookie: alice.cookie, body: { flag: '' } })
  check('empty flag rejected', badFlag.status === 400, String(badFlag.status))

  // Alice's solve unlocks the second challenge for Alice, not for Bob.
  const aliceList = await call('GET', `/events/${eventSlug}/challenges`, { cookie: alice.cookie })
  const bobList = await call('GET', `/events/${eventSlug}/challenges`, { cookie: bob.cookie })
  const aliceSecond = aliceList.data.challenges.find(c => c.slug === 'smoke-second')
  const bobSecond = bobList.data.challenges.find(c => c.slug === 'smoke-second')
  check('solve unlocks next challenge for the solver', aliceSecond?.isUnlocked === true)
  check('progress is not shared with another participant', bobSecond?.isUnlocked === false)

  const aliceFirst = aliceList.data.challenges.find(c => c.slug === 'smoke-first')
  check('list reports snapshotted award for solved challenge', aliceFirst?.pointsAwarded === 70 && aliceFirst?.isSolved === true,
    JSON.stringify(aliceFirst))
  check('list summary uses award not base points', aliceList.data.earnedPoints === 70,
    String(aliceList.data.earnedPoints))
  check('list reports projected award for open challenge', aliceSecond?.pointsIfSolved === 100,
    JSON.stringify(aliceSecond))

  const bobRight = await call('POST', `/events/${eventSlug}/challenges/smoke-first/submit`, { cookie: bob.cookie, body: { flag: 'individual_flag_1' } })
  check('second participant scores independently', bobRight.status === 200 && bobRight.data.pointsAwarded === 100,
    JSON.stringify(bobRight.data))

  // ---- database assertions ----
  const solves = await prisma.challengeSolve.findMany({
    where: { eventId: event.id },
    include: { individualRewards: true }
  })
  const individualRewards = await prisma.individualReward.findMany({ where: { eventId: event.id } })
  const submissions = await prisma.challengeSubmission.findMany({ where: { eventId: event.id } })

  check('two individual solves', solves.length === 2, String(solves.length))
  check('every solve has an individual registration', solves.every(s => typeof s.registrationId === 'string' && s.registrationId))
  check('one individual reward per solve', individualRewards.length === 2, String(individualRewards.length))
  check('alice reward is 70 after three hints', individualRewards.some(r => r.points === 70), JSON.stringify(individualRewards))
  check('bob reward is 100 without hints', individualRewards.some(r => r.points === 100), JSON.stringify(individualRewards))
  check('submissions recorded', submissions.length >= 4, String(submissions.length))
  check('no plaintext flag stored', submissions.every(s => /^[a-f0-9]{64}$/.test(s.submittedFlagHash)))
  check('submission attribution', submissions.every(s => s.registrationId && s.eventId === event.id))

  out.push(`\n${out.filter(l => l.startsWith('PASS')).length} passed, ${out.filter(l => l.startsWith('FAIL')).length} failed`)
}

try {
  await main()
} catch (error) {
  out.push(`FAIL harness: ${error.message}`)
  process.exitCode = 1
} finally {
  const event = await prisma.event.findUnique({ where: { slug: eventSlug } })
  if (event) {
    await prisma.individualReward.deleteMany({ where: { eventId: event.id } })
    await prisma.challengeSolve.deleteMany({ where: { eventId: event.id } })
    await prisma.challengeSubmission.deleteMany({ where: { eventId: event.id } })
    await prisma.hintUnlock.deleteMany({ where: { eventId: event.id } })
    await prisma.challengeHint.deleteMany({ where: { eventId: event.id } })
    await prisma.challenge.deleteMany({ where: { eventId: event.id } })
    await prisma.eventRegistration.deleteMany({ where: { eventId: event.id } })
    await prisma.event.delete({ where: { id: event.id } })
  }
  for (const id of ids.users) await prisma.user.delete({ where: { id } }).catch(() => {})
  console.log(out.join('\n'))
  await prisma.$disconnect()
}
