// Throwaway end-to-end smoke test. Creates its own event/users/challenges,
// exercises the HTTP API, then deletes everything it created.
import 'dotenv/config'
import argon2 from 'argon2'
import { prisma } from '../src/config/database.js'
import { hashFlag } from '../src/utils/flag.util.js'

const BASE = 'http://localhost:4000/api'
const tag = Math.random().toString(36).slice(2, 8)
const eventSlug = `smoke-${tag}`
const ids = { users: [], sessions: [] }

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

  const solo = await makeUser('solo')
  const lead = await makeUser('lead')
  const mate = await makeUser('mate')

  for (const [user, roll] of [[solo, 'S1'], [lead, 'S2'], [mate, 'S3']]) {
    const r = await call('POST', `/events/${eventSlug}/register`, {
      cookie: user.cookie,
      body: { rollNumber: `${roll}${tag}`, studyYear: 'FIRST' }
    })
    if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.data)}`)
  }

  const teamRes = await call('POST', `/events/${eventSlug}/teams`, {
    cookie: lead.cookie,
    body: { name: `Smoke Squad ${tag}` }
  })
  if (teamRes.status !== 201) throw new Error(`team create failed: ${teamRes.status}`)

  const joinRes = await call('POST', `/events/${eventSlug}/teams/join`, {
    cookie: mate.cookie,
    body: { inviteCode: teamRes.data.team.inviteCode }
  })
  check('team join', joinRes.status === 200, String(joinRes.status))

  await prisma.event.update({ where: { id: event.id }, data: { status: 'LIVE' } })

  const soloChallenge = await prisma.challenge.create({
    data: {
      eventId: event.id, title: 'Smoke Solo', slug: 'smoke-solo',
      description: 'solo description', category: 'Test', mode: 'SOLO',
      status: 'PUBLISHED', points: 100, sortOrder: 1,
      flagHash: hashFlag('solo_flag_1')
    }
  })
  const teamChallenge = await prisma.challenge.create({
    data: {
      eventId: event.id, title: 'Smoke Team', slug: 'smoke-team',
      description: 'team description', category: 'Test', mode: 'TEAM',
      status: 'PUBLISHED', points: 100, sortOrder: 2,
      flagHash: hashFlag('team_flag_1')
    }
  })
  const hints = {}
  for (const ch of [soloChallenge, teamChallenge]) {
    hints[ch.slug] = []
    for (const n of [1, 2, 3]) {
      hints[ch.slug].push(await prisma.challengeHint.create({
        data: { eventId: event.id, challengeId: ch.id, orderNumber: n, content: `Hint ${n} for ${ch.slug}` }
      }))
    }
  }

  // ---- solo flow ----
  const list = await call('GET', `/events/${eventSlug}/challenges`, { cookie: solo.cookie })
  check('solo sees list', list.status === 200 && list.data.participationMode === 'SOLO')
  const soloItem = list.data.challenges.find(c => c.slug === 'smoke-solo')
  const teamItem = list.data.challenges.find(c => c.slug === 'smoke-team')
  check('solo mode filter', soloItem?.modeAvailable === true && teamItem?.modeAvailable === false)
  check('solo descriptions exposed', typeof list.data.challenges[0].description === 'string')

  const detail = await call('GET', `/events/${eventSlug}/challenges/smoke-solo`, { cookie: solo.cookie })
  check('detail shape', detail.status === 200 && detail.data.challenge.hasFile === false && typeof detail.data.challenge.description === 'string')

  const h0 = await call('GET', `/events/${eventSlug}/challenges/smoke-solo/hints`, { cookie: solo.cookie })
  check('hints listed', h0.status === 200 && h0.data.hints.length === 3)
  check('locked content hidden', h0.data.hints.every(h => h.content === undefined))
  check('first hint is next', h0.data.hints[0].isNext === true && h0.data.hints[1].isNext === false)

  const hSkip = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/hints/${hints['smoke-solo'][1].id}/unlock`, { cookie: solo.cookie })
  check('out-of-order unlock rejected', hSkip.status === 409, String(hSkip.status))

  const h1 = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/hints/${hints['smoke-solo'][0].id}/unlock`, { cookie: solo.cookie })
  check('hint 1 unlock', h1.status === 200 && h1.data.hint.content === 'Hint 1 for smoke-solo')
  const h1again = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/hints/${hints['smoke-solo'][0].id}/unlock`, { cookie: solo.cookie })
  check('hint unlock idempotent', h1again.status === 200)
  const h0b = await call('GET', `/events/${eventSlug}/challenges/smoke-solo/hints`, { cookie: solo.cookie })
  check('only unlocked content shown', h0b.data.hints[0].content === 'Hint 1 for smoke-solo' && h0b.data.hints[1].content === undefined)
  check('next hint advances', h0b.data.hints[1].isNext === true)
  check('hint cost is exposed', h0b.data.pointsPerHint === 10 && h0b.data.hintsUnlocked === 1, JSON.stringify(h0b.data))
  check('projected award after one hint', h0b.data.pointsIfSolved === 90 && h0b.data.basePoints === 100)

  await call('POST', `/events/${eventSlug}/challenges/smoke-solo/hints/${hints['smoke-solo'][1].id}/unlock`, { cookie: solo.cookie })
  await call('POST', `/events/${eventSlug}/challenges/smoke-solo/hints/${hints['smoke-solo'][2].id}/unlock`, { cookie: solo.cookie })
  const h0c = await call('GET', `/events/${eventSlug}/challenges/smoke-solo/hints`, { cookie: solo.cookie })
  check('three hints cost 30%', h0c.data.hintsUnlocked === 3 && h0c.data.pointsDeducted === 30 && h0c.data.pointsIfSolved === 70)

  const wrong = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/submit`, { cookie: solo.cookie, body: { flag: 'nope' } })
  check('wrong flag', wrong.status === 200 && wrong.data.correct === false && wrong.data.solved === false)

  const right = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/submit`, { cookie: solo.cookie, body: { flag: '  solo_flag_1  ' } })
  check('solo solve applies the hint penalty', right.status === 200 && right.data.correct === true && right.data.pointsAwarded === 70,
    JSON.stringify(right.data))
  check('hint penalty is reported', right.data.hintPenalty?.hintsUsed === 3 && right.data.hintPenalty?.pointsDeducted === 30,
    JSON.stringify(right.data.hintPenalty))

  const again = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/submit`, { cookie: solo.cookie, body: { flag: 'solo_flag_1' } })
  check('duplicate solve not re-awarded', again.data.alreadySolved === true)

  const badFlag = await call('POST', `/events/${eventSlug}/challenges/smoke-solo/submit`, { cookie: solo.cookie, body: { flag: '' } })
  check('empty flag rejected', badFlag.status === 400, String(badFlag.status))

  const forbidden = await call('GET', `/events/${eventSlug}/challenges/smoke-team`, { cookie: solo.cookie })
  check('mode mismatch blocked', forbidden.status === 403, String(forbidden.status))

  // ---- team flow ----
  const th = await call('POST', `/events/${eventSlug}/challenges/smoke-team/hints/${hints['smoke-team'][0].id}/unlock`, { cookie: lead.cookie })
  check('team hint unlock', th.status === 200 && th.data.sharedWith === 2, JSON.stringify(th.data))

  const mateHints = await call('GET', `/events/${eventSlug}/challenges/smoke-team/hints`, { cookie: mate.cookie })
  check('team hint shared with member', mateHints.data.hints[0].content === 'Hint 1 for smoke-team')

  const teamSolve = await call('POST', `/events/${eventSlug}/challenges/smoke-team/submit`, { cookie: lead.cookie, body: { flag: 'team_flag_1' } })
  check('team solve', teamSolve.status === 200 && teamSolve.data.correct === true, JSON.stringify(teamSolve.data))

  // ---- database assertions ----
  const solves = await prisma.challengeSolve.findMany({ where: { eventId: event.id } })
  const teamRewards = await prisma.teamReward.findMany({ where: { eventId: event.id } })
  const individualRewards = await prisma.individualReward.findMany({ where: { eventId: event.id } })
  const submissions = await prisma.challengeSubmission.findMany({ where: { eventId: event.id } })
  const soloSubs = submissions.filter(s => s.registrationId === (solves.find(sv => sv.soloRegistrationId)?.soloRegistrationId))

  check('two solves', solves.length === 2, String(solves.length))
  check('one team reward of 90', teamRewards.length === 1 && teamRewards[0].points === 90, JSON.stringify(teamRewards))
  check('three individual rewards', individualRewards.length === 3, String(individualRewards.length))
  check('solo reward 70 after three hints', individualRewards.some(r => r.points === 70), JSON.stringify(individualRewards))
  check('team split 45/45 after one hint', individualRewards.filter(r => r.points === 45).length === 2)
  check('submissions recorded', submissions.length >= 4, String(submissions.length))
  check('no plaintext flag stored', soloSubs.every(s => /^[a-f0-9]{64}$/.test(s.submittedFlagHash)))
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
    await prisma.teamReward.deleteMany({ where: { eventId: event.id } })
    await prisma.challengeSolve.deleteMany({ where: { eventId: event.id } })
    await prisma.challengeSubmission.deleteMany({ where: { eventId: event.id } })
    await prisma.hintUnlock.deleteMany({ where: { eventId: event.id } })
    await prisma.challengeHint.deleteMany({ where: { eventId: event.id } })
    await prisma.challenge.deleteMany({ where: { eventId: event.id } })
    await prisma.teamChange.deleteMany({ where: { eventId: event.id } })
    await prisma.squadMember.deleteMany({ where: { eventId: event.id } })
    await prisma.squad.deleteMany({ where: { eventId: event.id } })
    await prisma.eventRegistration.deleteMany({ where: { eventId: event.id } })
    await prisma.event.delete({ where: { id: event.id } })
  }
  for (const id of ids.users) await prisma.user.delete({ where: { id } }).catch(() => {})
  console.log(out.join('\n'))
  await prisma.$disconnect()
}
