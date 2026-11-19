// Mission 5 — The Encrypted Transmission
//
// A file-only puzzle: the player decodes Base64, then reverses a Caesar shift.
// Two attachments are served from challenges/assets/challenge-5/.
//
// No sandbox and no URL interpolation are needed for this mission.

export default {
  slug: 'challenge-5',
  title: 'The Encrypted Transmission',
  category: 'Cryptography',
  difficulty: 'BEGINNER',
  mode: 'BOTH',
  points: 300,
  sortOrder: 5,
  isOptional: false,

  // Plaintext flag is supplied at seed time; only its HMAC is stored.
  flagEnv: 'FLAG_CHALLENGE_5',

  description: `NORTHSTAR RECORDS
INTERCEPTED — TRANSMISSION 05
17 APRIL 2018 · INTERNAL COMMUNICATION

Someone tried to hide this message twice. The first layer disguises its representation. The second conceals its actual contents.

The original operator left a note: "Reverse the process. Don't trust what you see at first."

Recovered files: transmission_05.txt and reference_05.txt

OPERATOR NOTE
ROTATION ATTEMPTS: 03
The original message used the opposite direction.

No decoder is provided. Work through the transformations by hand using the reference sheet.`,

  hints: [
    'The transmission has two transformations. Reverse them in the opposite order.',
    'The first transformation is Base64. The reference sheet shows how groups of four characters become bytes; the result is still not the final message.',
    'Every letter in the decoded text is shifted by the same amount. The metadata records the rotation, and the original used the opposite direction.'
  ]
}
