// Mission 4 — The Administrator
//
// The portal represents the session as a JWT and trusts the role claim without
// verifying the signature. The dashboard exposes a rebuild/restore tool so the
// whole challenge can be solved with one browser and no developer tools.
//
// ADMIN_URL is baked into the briefing at seed time so the link can change when
// the sandbox is hosted, without editing this file.

const ADMIN_URL = process.env.ADMIN_URL || 'http://localhost:4001'

export default {
  slug: 'challenge-4',
  title: 'The Administrator',
  category: 'Authentication',
  difficulty: 'MEDIUM',
  mode: 'BOTH',
  points: 250,
  sortOrder: 4,
  isOptional: false,

  // Plaintext flag is supplied at seed time; only its HMAC is stored.
  flagEnv: 'FLAG_CHALLENGE_4',

  description: `RECOVERED SECURITY INCIDENT #004

An old employee account was discovered with administrative privileges that were never granted. The operator insisted the account had always been a normal user, and the audit log agrees: no grant was ever recorded.

A backup of the abandoned Northstar Records access portal is still online. It has an ordinary account area and a restricted administrator section.

Your task: sign in with the supplied guest account, work out how the portal represents your session, and reach the administrator area.

The portal is a deliberately broken rebuild, made only for this investigation. It holds no real records and shares nothing with the PROJECT UNKNOWN platform.

Start here: ${ADMIN_URL}

Guest credentials: archive_operator / reading-room-2018

Scope: this portal only. Do not attack any other system.`,

  hints: [
    'Your dashboard shows how your session is represented. Read the token it displays.',
    'The middle section of a token is readable JSON. Look for the field that describes what your account is allowed to do.',
    'This legacy build never verifies the signature, so a changed payload is still trusted. Rebuild the token with the administrator role and restore it.'
  ]
}
