// Mission 2 — The Hidden Gateway
//
// Front door on the entry port is a decoy. The archive node is on port 2026.
// Three records are listed; record004 is not, and holds the flag.
//
// GATEWAY_URL is baked into the briefing at seed time so the clickable link can
// change when the sandbox is hosted, without editing this file.

const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:8080'

export default {
  slug: 'challenge-2',
  title: 'The Hidden Gateway',
  category: 'Web Recon',
  difficulty: 'BEGINNER',
  mode: 'BOTH',
  points: 150,
  sortOrder: 2,
  isOptional: false,

  // Plaintext flag is supplied at seed time; only its HMAC is stored.
  flagEnv: 'FLAG_CHALLENGE_2',

  description: `The document was not the only thing left behind.

A backup gateway from the decommissioned archive service is still reachable. It was never shut down properly, and it is not the entrance you want.

Start here: ${GATEWAY_URL}

The archive behind it was meant to be cleaned out. It was not. Records were sealed, then forgotten, and the index no longer agrees with the storage.

Your task: find a way into the archive node behind that gateway and recover the sealed record.

Scope: the gateway host only. Do not scan or attack any other system.`,

  hints: [
    'The front door is a decoy, and it tells you so. Read what it says very literally.',
    'Ports are numbers. The clue points at a year, and this operation has one.',
    'The archive is indexed by record id. Three records are listed; the index does not have to stop at three.'
  ]
}
