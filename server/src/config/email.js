const RESEND_ENDPOINT = 'https://api.resend.com/emails'

export async function sendVerificationEmail(email, verificationUrl) {
  const { RESEND_API_KEY, MAIL_FROM } = process.env

  // Local development: print the link instead of sending email.
  if (!RESEND_API_KEY || !MAIL_FROM) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Email service is not configured')
    }

    console.log('\n--- EMAIL VERIFICATION ---')
    console.log(`Recipient: ${email}`)
    console.log(`Verification URL: ${verificationUrl}`)
    console.log('--------------------------\n')
    return
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: MAIL_FROM,
      to: [email],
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
    })
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(
      `Resend rejected the verification email (${response.status})` +
        (detail ? `: ${detail}` : '')
    )
  }
}
