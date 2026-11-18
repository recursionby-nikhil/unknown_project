// Mission 4 sandbox — the Northstar Records legacy access portal.
//
// Deliberately vulnerable: the administrator route trusts the role claim in the
// session token and never verifies the token signature. The "restore session"
// endpoint accepts any well-formed token for the same reason.
//
// Everything is in memory. No database, no platform secrets, no shared cookie,
// no outbound network. The flag comes from the environment.

import http from 'node:http'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

import { createToken, decodeToken, rebuildToken } from './token.js'
import {
  renderLogin,
  renderDashboard,
  renderAdmin,
  renderForbidden,
  renderBadRequest,
  renderNotFound
} from './content.js'

function parsePort(value, fallback, name) {
  const port = Number(value ?? fallback)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a valid port number`)
  }

  return port
}

const PORT = parsePort(process.env.ADMIN_PORT, 4001, 'ADMIN_PORT')
const HOST = process.env.HOST || '0.0.0.0'
const FLAG = process.env.FLAG_CHALLENGE_4
const GUEST_PASSWORD = process.env.GUEST_PASSWORD || 'reading-room-2018'
const SECURE_COOKIES = process.env.SECURE_COOKIES === '1'
const COOKIE_NAME = 'northstar_admin_session'
const MAX_BODY_BYTES = 8192

if (!FLAG) {
  console.error(
    'FLAG_CHALLENGE_4 is required. Refusing to start without a flag.'
  )
  process.exit(1)
}

const SALT_BYTES = 16

function hashPassword(password, salt) {
  return scryptSync(password, salt, 32)
}

function makeUser({ sub, role, password }) {
  const salt = randomBytes(SALT_BYTES)

  return { sub, role, salt, hash: hashPassword(password, salt) }
}

// One guest account whose password is published in the briefing, and one
// administrator whose password is random and never revealed. The only way to
// the admin area is the token bug.
const users = new Map([
  [
    'archive_operator',
    makeUser({ sub: 'employee_104', role: 'user', password: GUEST_PASSWORD })
  ],
  [
    'admin',
    makeUser({
      sub: 'employee_001',
      role: 'admin',
      password: randomBytes(32).toString('hex')
    })
  ]
])

const sampleToken = createToken({
  sub: 'employee_091',
  username: 'reading_room',
  role: 'user',
  iat: 1713398400
})

function verifyPassword(user, password) {
  const attempt = hashPassword(password, user.salt)

  return (
    attempt.length === user.hash.length &&
    timingSafeEqual(attempt, user.hash)
  )
}

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'"
}

function sendHtml(res, status, html, extraHeaders = {}) {
  res.writeHead(status, {
    ...BASE_HEADERS,
    'Content-Type': 'text/html; charset=utf-8',
    ...extraHeaders
  })
  res.end(html)
}

function redirect(res, location, extraHeaders = {}) {
  res.writeHead(302, { ...BASE_HEADERS, Location: location, ...extraHeaders })
  res.end()
}

function sessionCookie(token, maxAge) {
  const attributes = [
    `${COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ]

  if (SECURE_COOKIES) {
    attributes.push('Secure')
  }

  return attributes.join('; ')
}

function parseCookies(header) {
  const cookies = {}

  if (!header) {
    return cookies
  }

  for (const part of header.split(';')) {
    const index = part.indexOf('=')

    if (index === -1) {
      continue
    }

    const name = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()

    if (name && !(name in cookies)) {
      cookies[name] = value
    }
  }

  return cookies
}

function getSession(req) {
  const token = parseCookies(req.headers.cookie ?? '')[COOKIE_NAME]

  if (!token) {
    return null
  }

  const decoded = decodeToken(token)

  if (!decoded) {
    return null
  }

  return {
    ...decoded,
    account: {
      username: String(decoded.payload.username ?? 'unknown'),
      sub: String(decoded.payload.sub ?? 'unknown')
    }
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    let tooLarge = false
    const chunks = []

    req.on('data', chunk => {
      size += chunk.length

      if (size > MAX_BODY_BYTES) {
        tooLarge = true
        return
      }

      chunks.push(chunk)
    })

    req.on('end', () => {
      if (tooLarge) {
        reject(new Error('Request body too large'))
        return
      }

      resolve(Buffer.concat(chunks).toString('utf8'))
    })

    req.on('error', reject)
  })
}

function normalizePath(pathname) {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1)
  }

  return pathname
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.writeHead(405, { ...BASE_HEADERS, Allow: 'GET, POST' }).end()
    return
  }

  let url

  try {
    url = new URL(req.url, 'http://portal.local')
  } catch {
    sendHtml(res, 400, renderBadRequest('The request could not be read.'))
    return
  }

  const path = normalizePath(url.pathname)
  const session = getSession(req)

  if (req.method === 'GET') {
    if (path === '/') {
      return redirect(res, session ? '/dashboard' : '/login')
    }

    if (path === '/login') {
      return session
        ? redirect(res, '/dashboard')
        : sendHtml(res, 200, renderLogin())
    }

    if (path === '/dashboard') {
      if (!session) {
        return redirect(res, '/login')
      }

      return sendHtml(
        res,
        200,
        renderDashboard({
          account: session.account,
          header: session.header,
          payload: session.payload,
          token: session.raw,
          sampleToken
        })
      )
    }

    if (path === '/admin') {
      if (!session) {
        return redirect(res, '/login')
      }

      if (session.payload.role !== 'admin') {
        return sendHtml(res, 403, renderForbidden({ payload: session.payload }))
      }

      return sendHtml(
        res,
        200,
        renderAdmin({ account: session.account, flag: FLAG })
      )
    }

    if (path === '/logout') {
      return redirect(res, '/login', {
        'Set-Cookie': sessionCookie('', 0)
      })
    }

    return sendHtml(res, 404, renderNotFound())
  }

  // POST
  let body

  try {
    body = new URLSearchParams(await readBody(req))
  } catch {
    return sendHtml(
      res,
      413,
      renderBadRequest('That request was too large for this portal.')
    )
  }

  if (path === '/login') {
    const username = body.get('username') ?? ''
    const password = body.get('password') ?? ''
    const user = users.get(username)

    if (!user || !verifyPassword(user, password)) {
      return sendHtml(
        res,
        401,
        renderLogin({ error: 'Invalid credentials.' })
      )
    }

    const token = createToken({
      sub: user.sub,
      username,
      role: user.role,
      iat: Math.floor(Date.now() / 1000)
    })

    return redirect(res, '/dashboard', {
      'Set-Cookie': sessionCookie(token, 3600)
    })
  }

  if (path === '/session/rebuild') {
    if (!session) {
      return redirect(res, '/login')
    }

    const payloadText = body.get('payload') ?? ''
    let payload

    try {
      payload = JSON.parse(payloadText)
    } catch {
      payload = null
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return sendHtml(
        res,
        400,
        renderDashboard({
          account: session.account,
          header: session.header,
          payload: session.payload,
          token: session.raw,
          sampleToken,
          notice: 'That payload is not a JSON object. Nothing was rebuilt.',
          noticeKind: 'error',
          payloadText,
          restoreText: session.raw
        })
      )
    }

    const rebuilt = rebuildToken(session.raw, payload)

    return sendHtml(
      res,
      200,
      renderDashboard({
        account: session.account,
        header: session.header,
        payload: session.payload,
        token: session.raw,
        sampleToken,
        notice:
          'Token rebuilt. The signature segment was left unchanged. Restore it below to apply it to this session.',
        noticeKind: 'ok',
        payloadText,
        restoreText: rebuilt
      })
    )
  }

  if (path === '/session/restore') {
    const token = (body.get('token') ?? '').trim()
    const decoded = decodeToken(token)

    if (!decoded) {
      return sendHtml(
        res,
        400,
        renderBadRequest(
          'That session token could not be read. A token has three dot-separated sections, and the first two must decode to JSON objects.'
        )
      )
    }

    return redirect(res, '/dashboard', {
      'Set-Cookie': sessionCookie(token, 3600)
    })
  }

  return sendHtml(res, 404, renderNotFound())
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(error => {
    console.error('request failed:', error.message)

    if (!res.headersSent) {
      sendHtml(
        res,
        500,
        renderBadRequest('The portal could not complete that request.')
      )
    } else {
      res.end()
    }
  })
})

server.listen(PORT, HOST, () => {
  console.log(`northstar access portal on http://${HOST}:${PORT}`)
})

function shutdown() {
  server.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
