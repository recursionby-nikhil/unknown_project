// Mission 6 sandbox — the Northstar forensic investigation portal.
//
// Browser-only challenge: evidence pages, a snapshot, a worksheet and a backup
// recovery console. The console accepts the original accession identifier and
// returns the recovered record, which contains the flag.
//
// The flag is read from the environment and is never embedded in a static page,
// a backup listing or a filename. Only the successful recovery response renders
// it. Everything is in memory; no database, no platform secrets, no cookies.

import http from 'node:http'

import {
  renderReport,
  renderEvidence,
  renderSnapshot,
  renderBackup,
  renderRecovered,
  renderReportWorksheet,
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

const PORT = parsePort(process.env.FORENSICS_PORT, 4002, 'FORENSICS_PORT')
const HOST = process.env.HOST || '0.0.0.0'
const FLAG = process.env.FLAG_CHALLENGE_6
const RECOVERY_CODE = process.env.RECOVERY_CODE || '017'
const MAX_BODY_BYTES = 2048

// The accession suffix is short enough to guess by script, so cap failed
// attempts per address. This is a small safeguard, not a replacement for edge
// rate limiting.
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000
const MAX_FAILED_ATTEMPTS = 10
const failedAttempts = new Map()

if (!FLAG) {
  console.error(
    'FLAG_CHALLENGE_6 is required. Refusing to start without a flag.'
  )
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

function redirect(res, location) {
  res.writeHead(302, { ...BASE_HEADERS, Location: location })
  res.end()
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

function normalizeReference(value) {
  return value
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/^A-2018-/, '')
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
    url = new URL(req.url, 'http://forensics.local')
  } catch {
    sendHtml(res, 400, renderNotFound())
    return
  }

  const path = normalizePath(url.pathname)

  if (req.method === 'GET') {
    if (path === '/') {
      return sendHtml(res, 200, renderReport())
    }

    if (path === '/report') {
      return sendHtml(res, 200, renderReportWorksheet())
    }

    if (path === '/evidence') {
      return sendHtml(res, 200, renderEvidence())
    }

    if (path === '/snapshot') {
      return sendHtml(res, 200, renderSnapshot())
    }

    if (path === '/backup') {
      return sendHtml(res, 200, renderBackup())
    }

    if (path === '/recovered') {
      // The recovered record is only rendered by a successful POST. Opening
      // this address directly does not reveal anything.
      return sendHtml(res, 404, renderNotFound())
    }

    return sendHtml(res, 404, renderNotFound())
  }

  // POST
  if (path !== '/recover') {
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
      renderBackup({ error: 'That recovery request was too large.' })
    )
  }

  const reference = (body.get('reference') ?? '').trim()

  if (!reference) {
    return sendHtml(
      res,
      400,
      renderBackup({ error: 'An accession reference is required.' })
    )
  }

  if (normalizeReference(reference) !== RECOVERY_CODE) {
    recordFailure(req)

    return sendHtml(
      res,
      403,
      renderBackup({
        error: 'That accession does not match any archived record.'
      })
    )
  }

  clearFailures(req)

  return sendHtml(res, 200, renderRecovered(FLAG))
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
  console.log(`northstar forensic portal on http://${HOST}:${PORT}`)
})

function shutdown() {
  server.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
