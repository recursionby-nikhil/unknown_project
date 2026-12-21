const RESEND_ENDPOINT = 'https://api.resend.com/emails'
const SEND_TIMEOUT_MS = 10_000
// Resend allows 2 requests/second by default. Space sends out so a burst of
// registrations or resends behind one campus network doesn't trip that limit.
const MIN_SEND_INTERVAL_MS = 600
const MAX_ATTEMPTS = 3
const BASE_RETRY_WAIT_MS = 1_000
const MAX_RETRY_WAIT_MS = 10_000

let sendQueue = Promise.resolve()
let nextSendAt = 0

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function waitForSendSlot() {
  const result = sendQueue.then(async () => {
    const wait = nextSendAt - Date.now()

    if (wait > 0) {
      await sleep(wait)
    }

    nextSendAt = Date.now() + MIN_SEND_INTERVAL_MS
  })

  // A failed send must never poison the queue for later emails.
  sendQueue = result.catch(() => {})
  return result
}

function retryAfterMs(value) {
  if (!value) return null

  const seconds = Number(value)
  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000)
  }

  const date = Date.parse(value)
  if (Number.isFinite(date)) {
    return Math.max(0, date - Date.now())
  }

  return null
}

// Thrown only for delivery problems, so callers can decide whether a failed
// send should fail the whole request (it usually should not).
export class EmailDeliveryError extends Error {
  constructor(message, options) {
    super(message, options)
    this.name = 'EmailDeliveryError'
  }
}

function printVerificationLink(email, verificationUrl, failed = false) {
  console.log(`\n--- EMAIL VERIFICATION${failed ? ' — DELIVERY FAILED' : ''} ---`)
  console.log(`Recipient: ${email}`)
  console.log(`Verification URL: ${verificationUrl}`)
  console.log('------------------------------------------\n')
}

function verificationEmail(verificationUrl) {
  return {
    subject: 'Verify your PROJECT UNKNOWN account',
    text: `Verify your account using this link: ${verificationUrl}`,
    html: `
      <h2>PROJECT UNKNOWN</h2>
      <p>Verify your email address to activate your account.</p>
      <p>
        <a href="${verificationUrl}">Verify my email</a>
      </p>
      <p>This link expires in 30 minutes.</p>
      <p>If you did not create this account, ignore this email.</p>
    `
  }
}

export async function sendVerificationEmail(email, verificationUrl) {
  const { RESEND_API_KEY, MAIL_FROM } = process.env

  // Local development: print the link instead of sending email.
  if (!RESEND_API_KEY || !MAIL_FROM) {
    if (process.env.NODE_ENV === 'production') {
      // Misconfigured in production is still recoverable by hand.
      printVerificationLink(email, verificationUrl, true)

      throw new EmailDeliveryError(
        'Email service is not configured (RESEND_API_KEY / MAIL_FROM)'
      )
    }

    printVerificationLink(email, verificationUrl)
    return
  }

  // Development: show every link, so a working Resend setup cannot hide it.
  if (process.env.NODE_ENV !== 'production') {
    printVerificationLink(email, verificationUrl)
  }

  const { subject, text, html } = verificationEmail(verificationUrl)

  const payload = JSON.stringify({
    from: MAIL_FROM,
    to: [email],
    subject,
    text,
    html
  })

  let lastError = null
  let lastDetail = ''
  let lastStatus = null

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    await waitForSendSlot()

    try {
      const response = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: payload,
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS)
      })

      if (response.ok) {
        return
      }

      lastStatus = response.status
      lastDetail = await response.text().catch(() => '')

      const retryable = response.status === 429 || response.status >= 500

      if (!retryable || attempt === MAX_ATTEMPTS) {
        break
      }

      const providerWait = retryAfterMs(response.headers.get('retry-after'))

      // A long Retry-After means a quota is exhausted, not a short burst;
      // fail fast instead of holding pending requests open.
      if (providerWait != null && providerWait > MAX_RETRY_WAIT_MS) {
        break
      }

      await sleep(providerWait ?? BASE_RETRY_WAIT_MS * attempt)
    } catch (cause) {
      lastError = cause
      lastStatus = null
      lastDetail = ''

      if (attempt === MAX_ATTEMPTS) {
        break
      }

      await sleep(BASE_RETRY_WAIT_MS * attempt)
    }
  }

  // The link is printed because delivery failed: an operator can still verify
  // the account by hand when a quota, bounce or domain problem blocks sending.
  printVerificationLink(email, verificationUrl, true)

  if (lastStatus != null) {
    throw new EmailDeliveryError(
      `Resend rejected the verification email (HTTP ${lastStatus})${
        lastStatus === 429 ? ' — daily/monthly quota or rate limit reached' : ''
      }${lastDetail ? `: ${lastDetail.slice(0, 500)}` : ''}`
    )
  }

  throw new EmailDeliveryError('Could not reach Resend', { cause: lastError })
}
