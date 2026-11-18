
import { createHmac, timingSafeEqual } from 'node:crypto'

const HASH_ALGORITHM = 'sha256'
const MAX_FLAG_LENGTH = 256

function getFlagSecret() {
  const secret = process.env.FLAG_HMAC_SECRET

  if (!secret || secret.length < 32) {
    throw new Error('FLAG_HMAC_SECRET is missing or too short')
  }

  return secret
}

function normalizeFlag(flag) {
  if (typeof flag !== 'string') {
    throw new TypeError('Flag must be a string')
  }

  const normalized = flag.trim()

  if (!normalized || normalized.length > MAX_FLAG_LENGTH) {
    throw new Error('Invalid flag length')
  }

  return normalized
}

export function hashFlag(flag) {
  const normalized = normalizeFlag(flag)

  return createHmac(HASH_ALGORITHM, getFlagSecret())
    .update(normalized, 'utf8')
    .digest('hex')
}

export function verifyFlag(submittedFlag, storedHash) {
  if (
    typeof storedHash !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(storedHash)
  ) {
    throw new Error('Invalid stored flag hash')
  }

  let submittedHash

  try {
    submittedHash = Buffer.from(hashFlag(submittedFlag), 'hex')
  } catch {
    return false
  }

  const expectedHash = Buffer.from(storedHash, 'hex')

  return timingSafeEqual(submittedHash, expectedHash)
}
