# Missions 2–7 — Design Proposal

> Status: **living document.** Missions 2–5 are implemented, seeded and published;
> missions 6–7 are still drafts. Deployment work is tracked separately in
> `docs/DEPLOYMENT.md`.
>
> Companion to mission 1 (*The Forgotten Document*, `challenge-1`, 100 pts).

---

## 1. Fixed constraints (from the platform, non-negotiable)

These come from the schema and services, not from taste:

| Constraint | Source | Effect on design |
|---|---|---|
| Max **3 hints** per challenge | `ChallengeHint_order_check` (`orderNumber BETWEEN 1 AND 3`) | Every mission gets exactly 3 hints. |
| Main missions unlock **strictly sequentially** in `sortOrder` | `challenge.service.js` | Mission 2 is locked until mission 1 is solved, 3 until 2, etc. |
| Optional challenges never block and are always visible | `challenge.service.js` | Side missions can be picked up at any time. |
| A non-optional challenge that is `SOLO`-only blocks every team, and vice versa | same | **All main-chain missions must be `mode: BOTH`.** Mode-specific challenges may only be optional. |
| Points must be positive; solves and rewards are immutable | DB checks, `challenge-submission.service.js` | Each hint costs 10% of the challenge award; the deduction is snapshotted at solve time. |
| Flags stored only as HMAC-SHA256; plaintext never persisted | `flag.util.js` | Organizers must keep the plaintext list safe; `FLAG_HMAC_SECRET` must not rotate. |
| No real campus or third-party infrastructure | `AGENTS.md` | Missions 2–4 need project-owned sandbox services with explicit scope statements in the briefing. |

**Flag format (decided):** every flag is unwrapped, matching mission 1
(`i_use_arch_btw_2026`). A `PU{...}` wrapper was rejected as inconsistent.

---

## 2. Chain overview

| # | Slug | Title | Category | Difficulty | Mode | Points | Optional |
|---|---|---|---|---|---|---|---|
| 1 | `challenge-1` | The Forgotten Document | Investigation | BEGINNER | BOTH | 100 | no |
| 2 | `challenge-2` | The Hidden Gateway | Network Recon | BEGINNER | BOTH | 150 | no |
| 3 | `challenge-3` | The Forgotten Directory | Web Recon | EASY | BOTH | 200 | no |
| 4 | `challenge-4` | The Administrator | Authentication | MEDIUM | BOTH | 250 | no |
| 5 | `challenge-5` | The Encrypted Transmission | Cryptography | BEGINNER | BOTH | 300 | no |
| 6 | `challenge-6` | The Missing Records | Forensics | MEDIUM | BOTH | 350 | no |
| 7 | `challenge-7` | The Final Archive | Investigation | HARD | BOTH | 400 | no |

Total main chain: **1750 points**, a strict +50 ladder from mission 1.

Two optional side missions are proposed in §10. They are not part of the chain and
can be added later without affecting anything above.

Suggested optional split once the chain works: keep one `TEAM`-only and one
`SOLO`-only side mission, which is the only place mode-specific play is safe.

---

## 3. Mission 2 — The Hidden Gateway  *(implemented)*

```yaml
slug: challenge-2
title: The Hidden Gateway
category: Web Recon
difficulty: BEGINNER
mode: BOTH
points: 150
sortOrder: 2
isOptional: false
status: PUBLISHED
```

**Briefing** (seeded copy, `GATEWAY_URL` interpolated at seed time)

> The document was not the only thing left behind.
>
> A backup gateway from the decommissioned archive service is still reachable.
> It was never shut down properly, and it is not the entrance you want.
>
> Start here: `http://localhost:8080`
>
> The archive behind it was meant to be cleaned out. It was not. Records were
> sealed, then forgotten, and the index no longer agrees with the storage.
>
> Your task: find a way into the archive node behind that gateway and recover the
> sealed record.
>
> Scope: the gateway host only. Do not scan or attack any other system.

**Mechanic**

- Entry point on port `8080` is a decoy. It answers every path with exactly:
  > You need to find another way to enter this challenge, the path leads to
  > current year.
- The archive node on port `2026` (the operation's year) answers on **any path**,
  on purpose. Participants arrive by changing the port in the platform URL, so
  `http://HOST:2026/events/.../challenge-2` must land on the index rather than a
  404. Only the `archive` query parameter is read; the path is ignored.
- The index lists records 001–003:
  - `record001` — Access Log
  - `record002` — System Note
  - `record003` — Archive Index
- Each record opens as `?archive=recordNNN` (relative link, so the current path is
  kept).
- `record004` — Final Transmission is not listed. It exists, and it holds the flag.
- The index says "3 of 4 records available", and record 002 says the visible list
  does not contain everything, so the missing id is inferable without being given.

**Solve path**

1. Open the advertised host on the entry port.
2. Read the decoy literally: the path leads to the current year.
3. Change the port to `2026`, keeping the rest of the URL.
4. Open a listed record to learn the id format.
5. Request `...challenge-2?archive=record004` and read the final transmission.

**Hints** (seeded; each costs 10% of this challenge's base points)

1. `The front door is a decoy, and it tells you so. Read what it says very literally.`
2. `Ports are numbers. The clue points at a year, and this operation has one.`
3. `The archive is indexed by record id. Three records are listed; the index does not have to stop at three.`

**Assets**: none on the platform side. The sandbox lives in `challenges/gateway`.

**Infrastructure** (`challenges/docker-compose.yml`)

- Zero-dependency Node HTTP service, two listeners, no filesystem or database.
- Read-only container, all capabilities dropped, non-root, internal network.
- Only the two published ports are reachable; nothing shared with the platform.
- User input is used only as a lookup key and is never reflected, so the page
  cannot be used for XSS. Unknown records return `404` without echoing the id;
  non-GET methods return `405`.

**Flag**: returned inside `record004`, supplied through `FLAG_CHALLENGE_2`.
The plaintext is deliberately not recorded in this repository; only its HMAC is
stored in the database. The same value must be set on the sandbox container and
used when seeding, or the challenge becomes unsolvable.

**Host link**: the briefing contains `GATEWAY_URL` (default
`http://localhost:8080`), so the player has a clickable entry point. Re-seed with
the real hostname once the sandbox is deployed.

**Unlock behaviour**: non-optional and `sortOrder: 2`, so it stays **locked**
until mission 1 is solved on the participant's own registration or team. It is
seeded `PUBLISHED` alongside mission 1.

## 4. Mission 3 — The Forgotten Directory  *(implemented)*

```yaml
slug: challenge-3
title: The Forgotten Directory
category: Web Recon
difficulty: EASY
mode: BOTH
points: 200
sortOrder: 3
isOptional: false
status: PUBLISHED
```

**Briefing** (seeded copy, `NORTHSTAR_URL` interpolated at seed time)

> Northstar Records is still online.
>
> It presents itself as an ordinary digitised-document archive, and it does not
> advertise that anything is hidden. Its robots.txt asks search engines to stay
> out of a directory that was never properly deleted.
>
> Your task: find the directory the site asks crawlers to ignore, open it in a
> normal browser, and read the record left inside.
>
> No special tools are required. A browser is enough.
>
> Start here: `http://localhost:3000`
>
> Scope: this site only. Do not scan or attack any other system.

**Mechanic**

- Fictional site `Northstar Records`: Home, About, Public Records. Realistic,
  restrained archival styling; nothing advertises a puzzle.
- `/robots.txt` is served as `text/plain` with `Disallow: /archive/` and
  `Disallow: /archive/old-records/`, plus commented maintenance-note pointers.
- `/archive/maintenance.txt` carries the maintenance note ("legacy records were
  moved, not deleted") and is referenced from a comment in `robots.txt`.
- `/archive/` exists as a page so the trail does not dead-end, but it does **not**
  link to the hidden directory.
- `/archive/old-records/` is a directory index listing three files with
  descriptions and dates. It is not linked from the navigation.
- `record_01.txt` (system documentation), `record_02.txt` (maintenance note),
  `record_03.txt` (final operator record) are plain text.
- `record_03.txt` ends with `FLAG 03: <flag>` and hands off to mission 4.
- Trailing slash is optional: `/archive/old-records` and
  `/archive/old-records/` serve the same page.

**Solve path**

1. Open the site from the briefing link.
2. Request `/robots.txt`.
3. Read the disallowed path `/archive/old-records/`.
4. Open it directly in the browser.
5. Open `record_03.txt` and read the flag.

Browser only: no scanning, no devtools, no source inspection, no terminal.

**Hints** (seeded; each costs 10% of this challenge's base points)

1. `Websites publish a small file that tells search-engine crawlers what they may read. It also lists the directories they should leave alone.`
2. `Look for robots.txt at the root of the site: http://localhost:3000/robots.txt`
3. `robots.txt names a directory under /archive/. Open that path directly in your browser and read the records inside.`

Hints 2 and 3 interpolate `NORTHSTAR_URL`, so re-seed after the site gets a real
hostname.

**Assets**: none on the platform side. The site lives in `challenges/northstar`.

**Infrastructure** (`challenges/docker-compose.yml`, service `northstar`)

- Zero-dependency Node HTTP service serving a fixed in-memory route map. No
  static-file handling, no filesystem access, so path traversal is structurally
  impossible.
- Read-only container, all capabilities dropped, non-root, internal network.
- Unknown paths return a styled `404` that does not echo the requested path;
  non-GET methods return `405`; query strings are ignored.
- No database, no platform secrets, no outbound network.

**Flag**: returned inside `record_03.txt`, supplied through `FLAG_CHALLENGE_3`.
Only its HMAC is stored in the database. The same value must be set on the
sandbox container and used when seeding, or the challenge becomes unsolvable.

**Unlock behaviour**: non-optional and `sortOrder: 3`, so it stays **locked**
until missions 1 and 2 are solved on the participant's own registration or team.

## 5. Mission 4 — The Administrator  *(implemented)*

```yaml
slug: challenge-4
title: The Administrator
category: Authentication
difficulty: MEDIUM
mode: BOTH
points: 250
sortOrder: 4
isOptional: false
status: PUBLISHED
```

**Briefing** (seeded copy, `ADMIN_URL` interpolated at seed time)

> RECOVERED SECURITY INCIDENT #004
>
> An old employee account was discovered with administrative privileges that were
> never granted. The operator insisted the account had always been a normal user,
> and the audit log agrees: no grant was ever recorded.
>
> A backup of the abandoned Northstar Records access portal is still online. It
> has an ordinary account area and a restricted administrator section.
>
> Your task: sign in with the supplied guest account, work out how the portal
> represents your session, and reach the administrator area.
>
> The portal is a deliberately broken rebuild, made only for this investigation.
> It holds no real records and shares nothing with the PROJECT UNKNOWN platform.
>
> Start here: `http://localhost:4001`
>
> Guest credentials: `archive_operator` / `reading-room-2018`
>
> Scope: this portal only. Do not attack any other system.

**Mechanic**

- The portal represents the session as a JWT in an `HttpOnly` cookie
  (`northstar_admin_session`), scoped to the sandbox host.
- The dashboard shows the account, the role badge, the decoded header, payload and
  signature, the raw token, and two tools:
  - **Rebuild token** — edit the payload JSON; the token is re-encoded and the
    existing signature segment is kept unchanged.
  - **Restore session** — paste a token; the portal sets it as the session cookie.
- The administrator route reads `payload.role` and **never verifies the
  signature**.
- `POST /session/restore` accepts any well-formed token, so a tampered or
  unsigned token is accepted.
- No developer tools and no external JWT sites are needed: the whole challenge
  runs through normal page forms. The page has no JavaScript.

**Planted vulnerabilities (do not fix)**

1. `/admin` trusts the role claim without signature verification.
2. `/session/restore` accepts any token that decodes to two JSON objects.

**Solve path**

1. Open the portal from the briefing link.
2. Sign in as the guest account.
3. Read the session panel: the payload contains `"role": "user"`.
4. Edit the payload to `"role": "admin"` and rebuild the token.
5. Restore the rebuilt token, then open `/admin`.

**Hints** (seeded; each costs 10% of this challenge's base points)

1. `Your dashboard shows how your session is represented. Read the token it displays.`
2. `The middle section of a token is readable JSON. Look for the field that describes what your account is allowed to do.`
3. `This legacy build never verifies the signature, so a changed payload is still trusted. Rebuild the token with the administrator role and restore it.`

**Assets**: none. The portal lives in `challenges/admin`.

**Infrastructure** (`challenges/docker-compose.yml`, service `admin`)

- Zero-dependency Node service, port `4001`, all state in memory.
- One guest account with a scrypt-hashed published password; one administrator
  account whose password is random at startup and never revealed.
- Read-only container, all capabilities dropped, non-root, internal network, no
  database, no outbound network.
- No platform cookie, secret or user table is read. In production the portal must
  have its **own hostname**: cookies are scoped by host, not port, so sharing a
  host would send the platform's `pu_session` cookie to the sandbox.
- `SECURE_COOKIES=1` behind TLS.

**Flag**: revealed on `/admin`, supplied through `FLAG_CHALLENGE_4`. The
confirmed value is not written in this repository; only its HMAC is stored.
After any participant solves, the flag must not change.

**Unlock behaviour**: non-optional and `sortOrder: 4`, so it stays **locked**
until missions 1–3 are solved on the participant's own registration or team.

## 6. Mission 5 — The Encrypted Transmission  *(implemented)*

```yaml
slug: challenge-5
title: The Encrypted Transmission
category: Cryptography
difficulty: BEGINNER
mode: BOTH
points: 300
sortOrder: 5
isOptional: false
status: PUBLISHED
```

**Briefing** (seeded copy)

> NORTHSTAR RECORDS
> INTERCEPTED — TRANSMISSION 05
> 17 APRIL 2018 · INTERNAL COMMUNICATION
>
> Someone tried to hide this message twice. The first layer disguises its
> representation. The second conceals its actual contents.
>
> The original operator left a note: "Reverse the process. Don't trust what you see
> at first."
>
> Recovered file: `transmission_05.txt`
>
> OPERATOR NOTE
> ROTATION ATTEMPTS: 03
> The original message used the opposite direction.
>
> No decoder is provided. Work through the transformations by hand.

**Puzzle**

```
transmission_05.txt
  RktIRk4gV0tIIE9SSi4gSU9ESiAwNTogd2toX3VoZnJ1Z3ZfdWhwaHBlaHU=

Base64 decode
  FKHFN WKH ORJ. IODJ 05: wkh_uhfrugv_uhphpehu

Caesar, reverse the recorded rotation (back 3)
  CHECK THE LOG. FLAG 05: the_records_remember
```

The briefing deliberately ships no decoding worksheet. Players must bring their
own understanding of Base64 or look it up outside the platform; the mission gives
the method (two layers, reversed) and the rotation metadata, not the tables.

**Mechanic**

- One attachment (`transmission_05.txt`), served by the generic asset route from
  `challenges/assets/challenge-5/`.
- No sandbox, no host, no JavaScript. Players can use paper.
- "CHECK THE LOG" hands the story to mission 6 (`incident.log`).

**Hints** (seeded, unlocked in order; each costs 10% of this challenge's base points)

1. `The transmission has two transformations. Reverse them in the opposite order.`
2. `The first transformation is Base64: it encodes bytes as printable characters, and it is not encryption. The result is still not the final message.`
3. `Every letter in the decoded text is shifted by the same amount. The metadata records the rotation, and the original used the opposite direction.`

**Assets**

| File | Lines | Purpose |
|---|---|---|
| `challenges/assets/challenge-5/transmission_05.txt` | 1 | The encoded message. |

**Infrastructure**: none. Files are downloaded through
`GET /:slug/challenges/:challengeSlug/files/:filename`, which requires the
challenge to be unlocked and only serves names present in the challenge's asset
directory.

**Flag**: `the_records_remember`, supplied through `FLAG_CHALLENGE_5`. Only its
HMAC is stored; the plaintext is not in this repository or the database.

**Unlock behaviour**: non-optional and `sortOrder: 5`, so it stays **locked**
until missions 1–4 are solved on the participant's own registration or team.

## 7. Mission 6 — The Missing Records  *(implemented)*

```yaml
slug: challenge-6
title: The Missing Records
category: Forensics
difficulty: MEDIUM
mode: BOTH
points: 350
sortOrder: 6
isOptional: false
status: PUBLISHED
```

**Briefing** (seeded copy, `FORENSICS_URL` interpolated at seed time)

> NORTHSTAR RECORDS — INVESTIGATION OPEN
> Incident report #2018-04
> 17 April 2018 · Internal Security Division
>
> Anomalous activity was detected in the archive:
> - multiple records were modified
> - administrator privileges were used unexpectedly
> - one archive record is missing
> - a partial backup snapshot survived
>
> The decrypted transmission said to check the log. The log led here.
>
> Your assignment: reconstruct the incident and recover the missing record. The
> portal holds the evidence files, the archive snapshot, a worksheet and the
> backup repository.
>
> Start here: `http://localhost:4002`
>
> The recovered record contains the flag. No terminal, no scanning and no
> external forensic tools are required. Scope: this portal only.

**Portal** (`challenges/forensics`, port `4002`)

| Page | Content |
|---|---|
| `/` | Incident report and summary |
| `/evidence` | Evidence A access logs, B modification history, C archive snapshot, D accession manifest |
| `/snapshot` | Backup-controller snapshot: 024 intact, 025 missing |
| `/backup` | Accession-indexed backup list, maintenance note, recovery console |
| `/report` | Worksheet with the three investigation questions |
| `POST /recover` | Recovery console; success renders RECORD_025 |

- Evidence is fixed in-memory text. No filesystem reads, no uploads, no scripts.
- The worksheet inputs stay in the browser and are never submitted.
- The recovery reference is the record's **original accession**, not its archive
  number. `017` and `A-2018-017` are accepted; `025`, `RECORD_025`,
  `record_025.bak` and other accessions are rejected.
- The access log is written on the compromised archive host. The snapshot comes
  from the independent backup controller, which is why the two disagree.
- The flag is rendered only in the successful `POST /recover` response.
  `GET /recovered` is a `404`, and no static page, backup listing or filename
  contains the flag.
- Failed references are capped at 10 per address per 10 minutes as a minimal
  anti-guessing safeguard; general throttling belongs at the edge.

**Solve path**

1. Read the incident report.
2. Evidence A shows `system_admin` deleting `RECORD_024` at 09:33:22. That is the
   obvious lead, and it is wrong.
3. Evidence C and the snapshot page show `RECORD_024` INTACT and `RECORD_025`
   MISSING. The snapshot was captured by the backup controller, outside the
   compromised archive host, so it is the trustworthy source.
4. Evidence B's last line hides its record field as Base64:
   `UkVDT1JEXzAyNQ==` decodes to `RECORD_025` — the deletion the access log
   omitted.
5. Evidence D maps `RECORD_025` to accession `A-2018-017`. Accessions are not
   sequential, so the archive number cannot be guessed.
6. The backup note says backups use the original accession. Enter `017` or
   `A-2018-017` in the console.
7. The recovered record renders FLAG 06 and names the erased original operator.

**Hints** (seeded, unlocked in order; each costs 10% of this challenge's base points; merged from the five-step draft to
fit the platform's three-hint limit)

1. `The access log and the archive snapshot disagree about which record was deleted. Work out which source the archive itself wrote.`
2. `One modification line hides its record number as Base64. Decode it to confirm the record the access log tried to erase.`
3. `Backups use the original accession identifier, not the archive number. Match the missing record in the manifest and enter its accession.`

**Assets**: none on the platform. The evidence lives inside the portal.

**Infrastructure** (`challenges/docker-compose.yml`, service `forensics`)

- Zero-dependency Node service, port `4002`, all state in memory.
- Read-only container, all capabilities dropped, non-root, internal network, no
  database, no platform cookie or secret.
- No authentication, no cookies and no user table. The flag comes from
  `FLAG_CHALLENGE_6`.
- In production the portal should have its own hostname, like the other
  sandboxes.

**Flag**: `the_original_operator_was_erased`, supplied through
`FLAG_CHALLENGE_6`. Only its HMAC is stored. The earlier draft flag
(`q3_student_records`) is rejected.

**Unlock behaviour**: non-optional and `sortOrder: 6`, so it stays **locked**
until missions 1–5 are solved on the participant's own registration or team.

## 8. Mission 7 — The Final Archive  *(implemented)*

```yaml
slug: challenge-7
title: The Final Archive
category: Investigation
difficulty: HARD
mode: BOTH
points: 400
sortOrder: 7
isOptional: false
status: PUBLISHED
```

**Briefing** (seeded copy, `FINAL_URL` interpolated at seed time)

> NORTHSTAR RECORDS — RESTRICTED
> FINAL ARCHIVE NOTICE
>
> You have recovered everything we failed to erase.
> But you still don't know what PROJECT UNKNOWN was.
> The six investigations were never independent.
> Every file, every account, every transmission was part of the same operation.
> The final archive is now accessible.
>
> Find the original creator. Discover why the project was abandoned. Determine
> what PROJECT UNKNOWN was really built for.
>
> — PROJECT ZERO
>
> The archive is sealed. The key was generated by the six investigations and is
> not stored in the portal.
>
> Start here: `http://localhost:4003`
>
> Scope: this portal only. No scanning, no external systems and no real
> infrastructure.

**Portal** (`challenges/final`, port `4003`)

| Page | Content |
|---|---|
| `/` | Restricted notice and the button to the archive |
| `/archive` | Sealed archive with the access-key form |
| `POST /archive` | Unlock; success renders the recovered document and FLAG 07 |

- The notice never contains the document or the final flag.
- `GET /document`, `/recovered`, `/flag` and every other direct path return
  `404`. Only a successful `POST /archive` renders the recovered document.
- The key comparison is server-side and case-sensitive. There is no session and
  no cookie: the document is returned in the unlock response itself.
- Failed keys are capped at 10 per address per 10 minutes.
- The archive has no database, no filesystem reads and no platform secret.

**Access key derivation**

1. Take the final segment of each flag, in mission order:

   | Mission | Flag | Segment |
   |---|---|---|
   | 1 | `i_use_arch_btw_2026` | `2026` |
   | 2 | `the_gateway_was_never_closed` | `closed` |
   | 3 | `the_records_were_altered` | `altered` |
   | 4 | `the_signature_was_never_checked` | `checked` |
   | 5 | `the_records_remember` | `remember` |
   | 6 | `the_original_operator_was_erased` | `erased` |

2. Join with underscores:
   `2026_closed_altered_checked_remember_erased`
3. SHA-256:
   `9ec9cc51997de8130fd4e146ffc258fad1d6895001daa0811a25bc03ca537447`
4. Base62-encode **the UTF-8 bytes of the lowercase hexadecimal digest string**
   with the alphabet `0-9A-Za-z` — not the raw 32-byte digest. This distinction
   changes the result.
5. Keep the first eight characters: **`DKDtUnsO`**

The full Base62 value is
`DKDtUnsOmiWpL8iVIraAInpGeTiWFcVEjrRTCkOX6AA5YNguqctQ9kwQddWw45ZL2pzggqKHUfEJWQo2O7CtFf`.

**Solve path**

1. Solve missions 1–6 and record each flag.
2. Notice that each flag ends in a usable word; extract them in mission order.
3. Join with underscores and hash, encode and slice as above, or use CyberChef:
   `SHA2('256',64,160)` → `To_Base62('0-9A-Za-z')` → `Take_bytes(0,8,false)`.
4. Open the archive and enter `DKDtUnsO`.
5. The recovered document reveals what PROJECT UNKNOWN was, names
   `operator_017`, and renders FLAG 07.

**Recovered document** (summary)

- PROJECT UNKNOWN preserved the original state of records and logged every
  change; it was built to make tampering impossible to hide.
- It found unauthorized modifications in the Northstar archive, so the
  administrator account was used to clean the archive, erase the creator and
  bury the project.
- Account identifier `operator_017` ties the finale back to the accession
  recovered in mission 6.
- Closing line: *PROJECT UNKNOWN was not erased because it failed. It was erased
  because it worked.*

**Hints** (seeded, unlocked in order; each costs 10% of this challenge's base points; the draft's four hints were merged to
fit the platform's three-hint limit)

1. `The six flags contain more than six answers. Look at how each one ends.`
2. `Preserve the original mission order. Join the extracted pieces using underscores.`
3. `The key went through three transformations: SHA-256, Base62 with the alphabet 0-9A-Za-z, then the first eight characters.`

**Hint gating — deliberate.** The finale is intentionally unsolvable without
hints. The portal gives the premise only: six investigations, six fragments, one
key. It never states the extraction, the ordering or the transformations.
Hint 1 carries the extraction, hint 2 the ordering and hint 3 the recipe; hint 3
is load-bearing and cannot be inferred from the game. Do **not** add a key
standard, fragment lengths, a worked example or a prefilled CyberChef recipe to
the portal — that would turn this into a different mission. The intended
contract is "read the hints, then execute", not "derive the recipe cold".

**Assets**: none on the platform. The document lives inside the portal.

**Infrastructure** (`challenges/docker-compose.yml`, service `final`)

- Zero-dependency Node service, port `4003`, all state in memory.
- Read-only container, all capabilities dropped, non-root, internal network, no
  database, no platform cookie or secret.
- `FLAG_CHALLENGE_7` is required. `FINAL_ACCESS_KEY` defaults to `DKDtUnsO`
  and must be re-derived if any of flags 1–6 change.
- In production the portal should have its own hostname, like the other
  sandboxes.

**Flag**: `the_truth_was_never_deleted`, supplied through `FLAG_CHALLENGE_7` and
submitted through the normal platform flow. It is unwrapped, like every other
flag. The old draft rule — a `PU{}`-wrapped SHA-256 fingerprint used *as* the
flag — is superseded: the fingerprint now derives the portal's access key, and
the final flag is a normal plaintext flag.

**Unlock behaviour**: non-optional and `sortOrder: 7`, so it stays **locked**
until missions 1–6 are solved on the participant's own registration or team.

## 9. Organizer checklist (what must exist before seeding)

| Item | Format | Owner | Notes |
|---|---|---|---|
| Flag 2–7 | plaintext, no wrapper | organizers | Kept out of Git; entered as env vars. |
| `GATEWAY_URL` | host or IP in sandbox | organizers | `challenges/gateway`; default `http://localhost:8080`. |
| `NORTHSTAR_URL` | host or IP in sandbox | organizers | `challenges/northstar`; default `http://localhost:3000`. |
| `ADMIN_URL` | host or IP in sandbox | organizers | `challenges/admin`; default `http://localhost:4001`. |
| `FORENSICS_URL` | host or IP in sandbox | organizers | `challenges/forensics`; default `http://localhost:4002`. |
| `FINAL_URL` | host or IP in sandbox | organizers | `challenges/final`; default `http://localhost:4003`. |
| `FINAL_ACCESS_KEY` | 8 Base62 chars | derived | `DKDtUnsO`; re-derive if flags 1–6 change. |
| Mission 3 site copy | built | content | `challenges/northstar/content.js`. |
| `transmission_05.txt` | text, 1 line | built | `challenges/assets/challenge-5/`. |
| Mission 6 portal copy | built | content | `challenges/forensics/content.js`. |
| Mission 7 portal copy | built | content | `challenges/final/content.js`. |
| 3 hints × 7 missions | text | content | All seven seeded. |

**Scope wording:** every mission that involves a host must name it explicitly and
state that nothing else is in scope. No mission may reference campus IP ranges,
real domains, staff accounts or physical locations.

---

## 10. Optional side missions (later, not blocking)

| Slug | Title | Mode | Points | Idea |
|---|---|---|---|---|
| `optional-1` | The Broken Signature | TEAM | 150 | Tamper with a signed download; flag in the rejected response. |
| `optional-2` | Night Watch | SOLO | 100 | Timed: a rotating code in a page that changes every 90 seconds. |

Kept out of the main chain because mode-specific challenges block the wrong
participants if they are non-optional.

---

## 11. Platform work this design requires

Before any mission can be published:

1. **Generic evidence assets — done.** Challenge files live in tracked
   `challenges/assets/<slug>/`; the detail response lists them and
   `GET .../files/:filename` serves only names present on disk. Mission 1's
   `document.jpg` moved there from the old gitignored `server/uploads/`.
2. **Repeatable seeder — done.** `server/scripts/upsert-challenge.mjs` creates or
   updates a challenge and its hints from a definition module, reads flags from env
   and supports `--publish` / `--draft`.
3. **Asset generation — done.** Mission 5 is a single fixed intercept line; no
   runtime generation is required.
4. **Sandbox compose file — done** for missions 2–4, 6 and 7, separate from the
   platform, with no shared network and no database access.
5. **Instructional copy check — pending deployment.** Briefings must be published
   with the scope warning intact; the platform does not strip it.

---

## 12. Decisions still open

1. **Finale rule — decided.** The six flag endings derive an archive access key
   (SHA-256 → Base62 → first 8, `DKDtUnsO`); the final flag is a normal plaintext
   flag submitted through the platform. No `PU{}` wrapper and no derived flag.
2. **Sandbox hosts** — missions 2–4, 6 and 7 currently ship `localhost`
   placeholders. Re-seed with real URLs during the deployment pass
   (`docs/DEPLOYMENT.md`).
3. **Finale hint gating — decided.** Mission 7 is intentionally unsolvable
   without hints; hints 1–3 are the solve path and hint 3 is mandatory. The
   portal must not gain a key standard or a fragment-length display.
4. **Hint penalty — decided.** Each unlocked hint costs 10% of the challenge's
   base points, rounded down (maximum three hints, so a solve keeps at least
   70%). The deduction is applied when the solve is created and snapshotted into
   `ChallengeSolve.pointsAwarded`, `IndividualReward.points` and
   `TeamReward.points`. For teams, distinct hints are counted once across the
   squad. Existing solves are not recalculated.

**Decided:** flags are unwrapped (no `PU{}` wrapper); points follow a strict +50
ladder (100/150/200/250/300/350/400 = 1750); missions 2–6 are built and published;
mission 4 stays MEDIUM at 250 with in-page token tooling (no devtools required);
mission 5 is BEGINNER at 300 with three free hints and no decoding worksheet;
mission 6 is MEDIUM at 350 with a browser-only forensic portal and recovery
console; mission 7 is HARD at 400 with a sealed final archive and an
intentionally hint-gated derivation; and every main-chain mission is `BOTH` and
non-optional.
