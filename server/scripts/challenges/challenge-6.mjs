// Mission 6 — The Missing Records
//
// A single recovered log. The player reconstructs the timeline, finds an
// unauthorised export, and decodes the one audit line that was written as
// Base64 instead of plain text. The decoded target names the flag.
//
// File-only: the log is served from challenges/assets/challenge-6/.

export default {
  slug: 'challenge-6',
  title: 'The Missing Records',
  category: 'Forensics',
  difficulty: 'MEDIUM',
  mode: 'BOTH',
  points: 350,
  sortOrder: 6,
  isOptional: false,

  // Plaintext flag is supplied at seed time; only its HMAC is stored.
  flagEnv: 'FLAG_CHALLENGE_6',

  description: `NORTHSTAR RECORDS — RECOVERED INCIDENT LOG
17 APRIL 2018

One incident log survived the cleanup. It is incomplete, but it is honest.

Between 02:00 and 03:00 something moved that should not have moved, and one audit line was never written in plain text.

Your task: reconstruct the timeline, find the export that did not belong, and identify the file that left the system.

The flag is that file's name: drop the directory and the extension. A file at /exports/example.csv would be example.

Recovered file: incident.log

The reference sheet from transmission 05 still applies. No decoder is provided.`,

  hints: [
    'Sort by time first. The gap is the story.',
    'One audit line carries a payload= value instead of readable fields. It is Base64, and an account opens the session from outside the archive network.',
    'The decoded upload names its target. Drop the directory and the extension: that name is the flag.'
  ]
}
