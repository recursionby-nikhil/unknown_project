// Mission 2 sandbox — two listeners, one decoy.
//
//   :ENTRY_PORT   always answers with the decoy line
//   :ARCHIVE_PORT the archive index and its records
//
// Zero dependencies, no filesystem, no database, no user input reflected back.
// The flag comes from the environment so it is never stored in this repo.

import http from 'node:http'

import {
  buildRecords,
  renderDecoy,
  renderIndex,
  renderRecord,
  renderNotFound
} from './content.js'

function parsePort(value, fallback, name) {
  const port = Number(value ?? fallback)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a valid port number`)
  }

  return port
}

const ENTRY_PORT = parsePort(process.env.ENTRY_PORT, 8080, 'ENTRY_PORT')
const ARCHIVE_PORT = parsePort(process.env.ARCHIVE_PORT, 2026, 'ARCHIVE_PORT')
const HOST = process.env.HOST || '0.0.0.0'

const FLAG = process.env.FLAG_CHALLENGE_2

if (!FLAG) {
  console.error(
    'FLAG_CHALLENGE_2 is required. Refusing to start without a flag.'
  )
  process.exit(1)
}

const records = buildRecords(FLAG)
const recordsById = new Map(records.map(record => [record.id, record]))

const SECURITY_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'"
}

function send(res, status, html, method) {
  res.writeHead(status, SECURITY_HEADERS)
  res.end(method === 'HEAD' ? undefined : html)
}

function isAllowedMethod(method) {
  return method === 'GET' || method === 'HEAD'
}

const entryServer = http.createServer((req, res) => {
  if (!isAllowedMethod(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  send(res, 200, renderDecoy(), req.method)
})

const archiveServer = http.createServer((req, res) => {
  if (!isAllowedMethod(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  let url

  try {
    url = new URL(req.url, 'http://archive.local')
  } catch {
    return send(res, 400, renderNotFound(), req.method)
  }

  // Any path is accepted on purpose. The advertised entry point is a page on
  // the platform, so participants reach this node by changing the port and
  // keeping the path. Only the `archive` query parameter selects a record.
  const recordId = url.searchParams.get('archive')

  // No query parameter: the public index.
  if (!recordId) {
    return send(res, 200, renderIndex(records), req.method)
  }

  const record = recordsById.get(recordId)

  if (!record) {
    return send(res, 404, renderNotFound(), req.method)
  }

  return send(res, 200, renderRecord(record), req.method)
})

entryServer.listen(ENTRY_PORT, HOST, () => {
  console.log(`decoy entry point on http://${HOST}:${ENTRY_PORT}`)
})

archiveServer.listen(ARCHIVE_PORT, HOST, () => {
  console.log(`archive node on http://${HOST}:${ARCHIVE_PORT}`)
})

function shutdown() {
  entryServer.close()
  archiveServer.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
