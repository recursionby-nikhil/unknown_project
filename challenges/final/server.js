// Mission 7 sandbox — the final archive.
//
// Browser-only finale: a notice page, a sealed archive behind a derived access
// key, and the recovered document. The key is the Base62 slice of the SHA-256
// fingerprint of the six extracted flag endings; the derivation is the puzzle,
// so the key is read from the environment and compared server-side.
//
// The final flag is read from the environment and rendered only in the
// successful unlock response. No static page, file or error response contains
// it. Everything is in memory; no database, no platform secrets, no cookies.

import http from 'node:http'
import { createHash, timingSafeEqual } from 'node:crypto'

import {
  renderNotice,
  renderLocked,
  renderArchive,
  renderNotFound,
  renderTooManyAttempts
} from './content.js'

function parsePort(value, fallback, name) {
  const port = Number(value ?? fallback)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a valid port number`)
  }

  return port
}

const PORT = parsePort(process.env.FINAL_PORT, 4003, 'FINAL_PORT')
const HOST = process.env.HOST || '0.0.0.0'
const FLAG = process.env.FLAG_CHALLENGE_7

// Derived offline from the six flags; see docs/MISSIONS_2-7.md. The archive
// only ever sees the finished key, never the source flags.
const ACCESS_KEY = process.env.FINAL_ACCESS_KEY || 'DKDtUnsO'
const MAX_BODY_BYTES = 2048

// The key is eight characters from a 62-symbol alphabet, so a script cannot
// realistically guess it. This cap is a small safeguard against a determined
// retry loop, not a replacement for edge rate limiting.
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000
const MAX_FAILED_ATTEMPTS = 10
const failedAttempts = new Map()

if (!FLAG) {
  console.error(
    'FLAG_CHALLENGE_7 is required. Refusing to start without a flag.'
  )
  process.exit(1)
}

if (!/^[0-9A-Za-z]{8}$/.test(ACCESS_KEY)) {
  console.error('FINAL_ACCESS_KEY must be exactly 8 Base62 characters.')
  process.exit(1)
}

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'"
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    ...BASE_HEADERS,
    'Content-Type': 'text/html; charset=utf-8'
  })
  res.end(html)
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

// Base62 is case-sensitive, so the key is trimmed but never case-folded.
function matchesKey(value) {
  const supplied = createHash('sha256').update(value, 'utf8').digest()
  const expected = createHash('sha256').update(ACCESS_KEY, 'utf8').digest()

  return timingSafeEqual(supplied, expected)
}

function attemptKey(req) {
  return req.socket.remoteAddress || 'unknown'
}

function isLockedOut(req) {
  const key = attemptKey(req)
  const entry = failedAttempts.get(key)

  if (!entry) {
    return false
  }

  if (Date.now() - entry.firstAt > ATTEMPT_WINDOW_MS) {
    failedAttempts.delete(key)
    return false
  }

  return entry.count >= MAX_FAILED_ATTEMPTS
}

function recordFailure(req) {
  const key = attemptKey(req)
  const now = Date.now()
  const entry = failedAttempts.get(key)

  if (!entry || now - entry.firstAt > ATTEMPT_WINDOW_MS) {
    failedAttempts.set(key, { count: 1, firstAt: now })
    return
  }

  entry.count += 1
}

function clearFailures(req) {
  failedAttempts.delete(attemptKey(req))
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.writeHead(405, { ...BASE_HEADERS, Allow: 'GET, POST' }).end()
    return
  }

  let url

  try {
    url = new URL(req.url, 'http://final.local')
  } catch {
    sendHtml(res, 400, renderNotFound())
    return
  }

  const path = normalizePath(url.pathname)

  if (req.method === 'GET') {
    if (path === '/') {
      return sendHtml(res, 200, renderNotice())
    }

    if (path === '/archive') {
      return sendHtml(res, 200, renderLocked())
    }

    // The recovered document is only rendered by a successful POST. Opening
    // these addresses directly does not reveal anything.
    return sendHtml(res, 404, renderNotFound())
  }

  // POST
  if (path !== '/archive') {
    return sendHtml(res, 404, renderNotFound())
  }

  if (isLockedOut(req)) {
    return sendHtml(res, 429, renderTooManyAttempts())
  }

  let body

  try {
    body = new URLSearchParams(await readBody(req))
  } catch {
    return sendHtml(
      res,
      413,
      renderLocked({ error: 'That unlock request was too large.' })
    )
  }

  const accessKey = (body.get('access_key') ?? '').trim()

  if (!accessKey) {
    return sendHtml(
      res,
      400,
      renderLocked({ error: 'An access key is required.' })
    )
  }

  if (!matchesKey(accessKey)) {
    recordFailure(req)

    return sendHtml(
      res,
      403,
      renderLocked({ error: 'That key does not open the archive.' })
    )
  }

  clearFailures(req)

  return sendHtml(res, 200, renderArchive(FLAG))
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(error => {
    console.error('request failed:', error.message)

    if (!res.headersSent) {
      sendHtml(res, 500, renderNotFound())
    } else {
      res.end()
    }
  })
})

server.listen(PORT, HOST, () => {
  console.log(`northstar final archive on http://${HOST}:${PORT}`)
})

function shutdown() {
  server.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
