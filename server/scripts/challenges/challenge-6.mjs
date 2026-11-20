// Mission 6 — The Missing Records
//
// Browser-only forensic investigation. The sandbox present in
// `challenges/forensics` serves an incident report, three evidence files, an
// archive snapshot, a worksheet and a backup recovery console. The flag is
// rendered only when the console accepts the original record identifier.
//
// FORENSICS_URL is baked into the briefing at seed time so the link can change
// when the sandbox is hosted, without editing this file.

const FORENSICS_URL = process.env.FORENSICS_URL || 'http://localhost:4002'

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

  description: `NORTHSTAR RECORDS — INVESTIGATION OPEN
Incident report #2018-04
17 April 2018 · Internal Security Division

Anomalous activity was detected in the archive:
- multiple records were modified
- administrator privileges were used unexpectedly
- one archive record is missing
- a partial backup snapshot survived

The decrypted transmission said to check the log. The log led here.

Your assignment: reconstruct the incident and recover the missing record. The portal holds the evidence files, the archive snapshot, a worksheet and the backup repository.

Start here: ${FORENSICS_URL}

The recovered record contains the flag. No terminal, no scanning and no external forensic tools are required. Scope: this portal only.`,

  hints: [
    'The access log and the archive snapshot disagree about which record was deleted. Work out which source the archive itself wrote.',
    'One modification line hides its record number as Base64. Decode it to confirm the record the access log tried to erase.',
    'Backups use the original accession identifier, not the archive number. Match the missing record in the manifest and enter its accession.'
  ]
}
