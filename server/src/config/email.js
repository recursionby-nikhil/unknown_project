
import nodemailer from 'nodemailer'

export async function sendVerificationEmail(email, verificationUrl) {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS,
    MAIL_FROM
  } = process.env

  // Local development: print the link instead of sending email.
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !MAIL_FROM) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Email service is not configured')
    }

    console.log('\n--- EMAIL VERIFICATION ---')
    console.log(`Recipient: ${email}`)
    console.log(`Verification URL: ${verificationUrl}`)
    console.log('--------------------------\n')
    return
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  })

  await transporter.sendMail({
    from: MAIL_FROM,
    to: email,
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
}
