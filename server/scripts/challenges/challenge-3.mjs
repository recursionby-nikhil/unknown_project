// Mission 3 — The Forgotten Directory
//
// A fictional archive site hides one directory from crawlers. The flag is in
// the last record inside it. Browser only: no scanning, no devtools.
//
// NORTHSTAR_URL is baked into the briefing and hints at seed time so the link
// can change when the site is hosted, without editing this file.

const NORTHSTAR_URL = process.env.NORTHSTAR_URL || 'http://localhost:3000'

export default {
  slug: 'challenge-3',
  title: 'The Forgotten Directory',
  category: 'Web Recon',
  difficulty: 'EASY',
  mode: 'BOTH',
  points: 200,
  sortOrder: 3,
  isOptional: false,

  // Plaintext flag is supplied at seed time; only its HMAC is stored.
  flagEnv: 'FLAG_CHALLENGE_3',

  description: `Northstar Records is still online.

It presents itself as an ordinary digitised-document archive, and it does not advertise that anything is hidden. Its robots.txt asks search engines to stay out of a directory that was never properly deleted.

Your task: find the directory the site asks crawlers to ignore, open it in a normal browser, and read the record left inside.

No special tools are required. A browser is enough.

Start here: ${NORTHSTAR_URL}

Scope: this site only. Do not scan or attack any other system.`,

  hints: [
    'Websites publish a small file that tells search-engine crawlers what they may read. It also lists the directories they should leave alone.',
    `Look for robots.txt at the root of the site: ${NORTHSTAR_URL}/robots.txt`,
    'robots.txt names a directory under /archive/. Open that path directly in your browser and read the records inside.'
  ]
}
