// Mission 3 sandbox — Northstar Records.
//
// A fictional archive site with one unlisted directory. Everything is served
// from an in-memory route map, so there is no static-file handling and no
// filesystem access: path traversal is structurally impossible.
//
// Zero dependencies. The flag comes from the environment.

import http from 'node:http'

import { buildSite, renderNotFound } from './content.js'

function parsePort(value, fallback, name) {
  const port = Number(value ?? fallback)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a valid port number`)
  }

  return port
}

const PORT = parsePort(process.env.NORTHSTAR_PORT, 3000, 'NORTHSTAR_PORT')
const HOST = process.env.HOST || '0.0.0.0'

const FLAG = process.env.FLAG_CHALLENGE_3

if (!FLAG) {
  console.error(
    'FLAG_CHALLENGE_3 is required. Refusing to start without a flag.'
  )
  process.exit(1)
}

const pages = buildSite(FLAG)

const CONTENT_TYPES = {
  html: 'text/html; charset=utf-8',
  text: 'text/plain; charset=utf-8'
}

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'"
}

function send(res, status, contentType, body, method) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': CONTENT_TYPES[contentType] ?? CONTENT_TYPES.html
  })
  res.end(method === 'HEAD' ? undefined : body)
}

function isAllowedMethod(method) {
  return method === 'GET' || method === 'HEAD'
}

// `/archive/old-records` and `/archive/old-records/` are the same page. A
// beginner typing the path without the trailing slash must not hit a 404, so
// the slash is normalised instead of redirecting.
function normalizePath(pathname) {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1)
  }

  return pathname
}

const server = http.createServer((req, res) => {
  if (!isAllowedMethod(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  let url

  try {
    url = new URL(req.url, 'http://northstar.local')
  } catch {
    return send(res, 400, 'html', renderNotFound(), req.method)
  }

  // Query strings are ignored: this site has no dynamic parameters.
  const page = pages.get(normalizePath(url.pathname))

  if (!page) {
    return send(res, 404, 'html', renderNotFound(), req.method)
  }

  return send(res, 200, page.type, page.body, req.method)
})

server.listen(PORT, HOST, () => {
  console.log(`northstar records on http://${HOST}:${PORT}`)
})

function shutdown() {
  server.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
