const RESEND_ENDPOINT = 'https://api.resend.com/emails'
const SEND_TIMEOUT_MS = 10_000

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

  let response

  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: [email],
        subject,
        text,
        html
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS)
    })
  } catch (cause) {
    printVerificationLink(email, verificationUrl, true)

    throw new EmailDeliveryError('Could not reach Resend', { cause })
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '')

    // The link is printed because delivery failed: an operator can still verify
    // the account by hand when a quota, bounce or domain problem blocks sending.
    printVerificationLink(email, verificationUrl, true)

    throw new EmailDeliveryError(
      `Resend rejected the verification email (HTTP ${response.status})${
        response.status === 429 ? ' — daily/monthly quota or rate limit reached' : ''
      }${detail ? `: ${detail.slice(0, 500)}` : ''}`
    )
  }
}
