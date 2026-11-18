// Minimal JWT helpers for the mission 4 sandbox.
//
// The portal signs tokens on login, but the administrator route deliberately
// decodes the payload without verifying the signature. That is the planted
// vulnerability for this challenge — do not "fix" it.

import { createHmac, randomBytes } from 'node:crypto'

const SECRET = randomBytes(32)
const HEADER = { alg: 'HS256', typ: 'JWT' }
const MAX_TOKEN_LENGTH = 4096

function encodeJson(value) {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')
}

export function createToken(payload) {
  const header = encodeJson(HEADER)
  const body = encodeJson(payload)
  const data = `${header}.${body}`
  const signature = createHmac('sha256', SECRET).update(data).digest('base64url')

  return `${data}.${signature}`
}

export function decodeToken(token) {
  if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) {
    return null
  }

  const parts = token.split('.')

  if (parts.length !== 3) {
    return null
  }

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'))
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))

    if (!header || typeof header !== 'object' || Array.isArray(header)) {
      return null
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return null
    }

    return { header, payload, signature: parts[2], raw: token }
  } catch {
    return null
  }
}

// Re-encode the payload and keep the original signature segment. If the payload
// changed, the signature no longer matches — which is the point of the exercise.
export function rebuildToken(token, payload) {
  const parts = token.split('.')
  const body = encodeJson(payload)

  return `${parts[0]}.${body}.${parts[2] ?? ''}`
}
