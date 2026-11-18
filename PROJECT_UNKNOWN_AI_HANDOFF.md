# PROJECT UNKNOWN --- AI Agent Handoff

> **Purpose:** Give any coding agent enough context to continue
> development without repeatedly rediscovering decisions, rebuilding
> completed features, or asking the user to repeat known information.
>
> **Last updated:** 18 November 2026\
> **Project status:** Core authentication, event registration, team
> management, and the initial challenge data model are implemented.
> Challenge submission, hint APIs, and the participant challenge UI
> remain to be completed.

------------------------------------------------------------------------

## 1. Project overview

**PROJECT UNKNOWN** is a campus mystery / alternate-reality-game (ARG)
combined with a beginner-friendly Capture The Flag (CTF) experience for
students at BIT Sindri.

Participants investigate a fictional digital incident through a sequence
of clues and missions. Challenges combine observation, logic, basic
cryptography, digital forensics, web reconnaissance, and controlled
security exercises.

The game must remain safe and isolated:

-   All vulnerable services and challenge infrastructure must be owned
    and controlled by the project.
-   Never direct participants to scan or attack campus networks, real
    accounts, public infrastructure, or systems without explicit
    authorization.
-   Fictional locations and story elements must not imply access to real
    restricted campus spaces.
-   Never expose participant email addresses, roll numbers, password
    hashes, session tokens, verification tokens, or challenge flag
    hashes to public clients.

## 2. How the coding agent should work

The user wants practical, technically accurate implementation---not
repeated planning or unnecessary audits.

-   Be direct and concise. Do not over-praise or claim something works
    without evidence.
-   Prefer step-by-step implementation with exact paths and commands.
-   Inspect the relevant existing code before changing it, but do not
    repeatedly inspect code that has already been confirmed correct.
-   Preserve working functionality. Make focused changes rather than
    replacing entire files without need.
-   Do not invent API response shapes, Prisma fields, route names, or
    dependencies. Read the actual implementation first.
-   Do not ask the user to re-confirm settled project decisions.
-   Do not recommend destructive database operations or migrations
    without a concrete need.
-   Do not change the stable `FLAG_HMAC_SECRET`; doing so invalidates
    existing stored flag hashes.
-   User explicitly requested: **do not generate images**.
-   The user is developing on **Omarchy Linux (Arch-based)**.

## 3. Stack and repository

### Stack

-   Frontend: React + Vite
-   Routing: React Router
-   HTTP client: Axios
-   Backend: Node.js + Express
-   Database: PostgreSQL
-   ORM: Prisma 7
-   Authentication: opaque random session tokens in HTTP-only cookies;
    only SHA-256 token hashes are stored in the database
-   Password hashing: Argon2id
-   Validation: Zod (already used in relevant routes)
-   Security middleware: Helmet, cookie-parser
-   Optional later: Docker for isolated challenge services, Socket.IO,
    Redis, Nginx

This is a **modular monolith** for the MVP. Do not introduce
microservices without a real requirement.

### Local environment

-   OS: Omarchy Linux / Arch-based
-   Project directory: `~/Projects/project-unknown`
-   Git branch: `main`
-   Node.js previously reported as `v26.13.0`
-   Frontend dev server: `http://localhost:5173`
-   Backend dev server: `http://localhost:4000`
-   Root npm workspaces run frontend and backend together using
    `npm run dev`.

### Main repository layout

``` text
project-unknown/
├── .agents/skills/project-unknown-builder/SKILL.md
├── AGENTS.md
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── VerifyEmail.jsx
│   │   │   └── Dashboard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   └── vite.config.js
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── scripts/
│   │   └── create-challenge-1.js
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── uploads/
│   │   └── challenges/
│   │       └── document.jpg
│   └── .env
├── docs/
│   └── BUILD_PLAN.md
├── package.json
└── .gitignore
```

Some files may have been added since this snapshot. Inspect the
repository when necessary.

## 4. Product and gameplay requirements

### Participation

-   Both solo and team participation are supported.
-   Team size is 1--4, including one-member teams.
-   Account registration and event registration are separate.
-   Event registration collects:
    -   Full name (account profile)
    -   Email (account profile)
    -   College roll/registration number
    -   Year of study (FIRST, SECOND, THIRD, FOURTH)
-   Email and roll number must be unique within an event.
-   Email must be verified before event registration/team operations.
-   A participant can be solo or belong to one active team per event.
-   A participant may switch teams during the event. Team membership
    changes are unlimited and must be logged.
-   Team members have equal status; there is no team leader privilege.

### Team scoring

For a team challenge worth `P` points with `N` members at solve time:

-   Team gets all `P` points.
-   Each member present at solve time receives `floor(P / N)` individual
    points.
-   Any remainder is discarded.
-   Members who join later receive no retroactive credit.
-   A member who leaves keeps already-earned individual points.
-   The old team retains its team reward.
-   Joining another team does not transfer old team rewards.
-   Rewards should be immutable records, not just mutable score
    counters.
-   Reward creation and membership snapshot must happen atomically.

### Challenge progression

-   Main missions unlock sequentially.
-   Optional challenges do not block the main sequence and are
    independently accessible.
-   Challenge mode can be `SOLO`, `TEAM`, or `BOTH`.
-   A participant must be eligible for the mode and have unlocked the
    challenge before accessing details, files, hints, or submitting
    flags.
-   Three progressive hints are planned.
-   Hints have no score penalty.
-   For team challenges, hints are shared with members present when
    unlocked. Later joiners do not receive historical unlocks.
-   Any current team member may submit a flag.
-   Duplicate solves must never award points twice.

### Challenge design principles

-   Approximately 60% observation/logic/investigation and 40% technical.
-   Most challenges should take 5--15 minutes.
-   Beginner-friendly missions first; optional advanced missions later.
-   Three progressive hints per mission.
-   Keep decoys fair and avoid making timed secret pages essential to
    progression.

## 5. Original mission plan

Keep these concepts unless the project owner changes them:

1.  **The Forgotten Document** --- steganography and image
    investigation.
2.  **The Hidden Gateway** --- controlled port discovery on a
    project-owned challenge host only.
3.  **The Forgotten Directory** --- web reconnaissance: robots.txt,
    comments, JavaScript, hidden routes.
4.  **The Administrator** --- deliberately vulnerable, isolated
    JWT/authorization exercise. Never connect it to the real platform's
    admin/auth system.
5.  **The Encrypted Transmission** --- Base64, Caesar, XOR, Vigenère, or
    similar introductory cryptography.
6.  **The Missing Records** --- fictional logs and timeline
    reconstruction.
7.  **Project Zero / Final Transmission** --- combine earlier flags and
    evidence to solve the mystery.

## 6. Current backend implementation

### Authentication

Relevant files:

-   `server/src/routes/auth.routes.js`
-   `server/src/middleware/auth.middleware.js`
-   `server/src/config/session.js`
-   `server/src/config/email.js`
-   `server/src/services/verification.service.js`

Implemented:

-   `POST /api/auth/register`
-   `POST /api/auth/login`
-   `POST /api/auth/logout`
-   `GET /api/auth/me`
-   `POST /api/auth/verify-email`
-   `POST /api/auth/resend-verification`

Authentication details:

-   Passwords use Argon2id.
-   Session token is random and sent as HTTP-only cookie `pu_session`.
-   Only SHA-256 hash of session token is stored.
-   Session TTL is seven days.
-   Verification token is random, stored as SHA-256 hash, and expires
    after 30 minutes.
-   Development email configuration logs a verification URL if SMTP is
    not configured.
-   Verification URL uses `APP_URL`, currently expected to be
    `http://localhost:5173`.

**Important frontend detail:** `VerifyEmail.jsx` uses a `useRef` guard
to prevent React StrictMode's development effect replay from sending the
one-time verification POST twice. Keep this guard. Email verification
was tested successfully after this fix.

Potential later hardening: make the verification endpoint idempotent.
This was intentionally deferred so development could continue.

### Event registration

Relevant file: `server/src/routes/events.routes.js`

Implemented:

-   `GET /api/events/:slug`
-   `POST /api/events/:slug/register`
-   `GET /api/events/:slug/registration`

Current event slug:

``` text
project-unknown-2026
```

The event record exists in the local database:

-   Name: `PROJECT UNKNOWN 2026`
-   Slug: `project-unknown-2026`
-   Status: `UPCOMING`

Do not change the event status just to test APIs. Use a separate
development event or controlled test setup when live status is required.

### Team management

Relevant file: `server/src/routes/teams.routes.js`

Implemented and manually tested:

-   `POST /api/events/:slug/teams` --- create team
-   `POST /api/events/:slug/teams/join` --- join or switch team using
    invite code
-   `POST /api/events/:slug/teams/leave` --- leave team
-   `GET /api/events/:slug/teams/me` --- get current team/participation
    state

Implementation characteristics:

-   Maximum four members.
-   Random invite codes.
-   Team mutation transactions lock the event row with
    `SELECT ... FOR UPDATE`.
-   Team changes are logged.
-   Empty teams are disbanded.
-   Membership and `participationMode` are kept consistent.
-   Event must be UPCOMING or LIVE for team mutations.
-   Email verification and active registration are required.

Tests already passed for create, join, leave, switching, capacity
rejection, invalid invite code, disbanded teams, and team-change logs.

**Do not rebuild team management. It is already implemented.**

### Challenge progression service

File: `server/src/services/challenge.service.js`

Export:

``` js
getParticipantChallenges(slug, userId)
```

Current behavior:

1.  Looks up event by slug.
2.  Requires event status `LIVE`.
3.  Requires active event registration.
4.  Loads current squad membership.
5.  Verifies `participationMode` and squad membership consistency.
6.  Rejects disbanded squads.
7.  Fetches published challenges sorted by `sortOrder`, then
    `createdAt`.
8.  Fetches solves for the current solo registration or current squad.
9.  Calculates sequential unlocking for applicable main challenges.
10. Optional challenges are unlocked independently.
11. Returns challenge progress with:
    -   `isSolved`
    -   `isUnlocked`
    -   `modeAvailable`
    -   `canAttempt`

**Security issue identified:** the current service originally selected
and returned `description` for every published challenge, including
locked challenges. A proposed patch was given to include descriptions
only when the challenge is both unlocked and mode-available. The user
has NOT confirmed applying that patch. Check the current file before
assuming it is fixed. Apply the focused fix if it is still needed.

### Challenge routes

File: `server/src/routes/challenge.routes.js`

Currently mounted in `server/src/app.js` at `/api/events`.

Implemented:

-   `GET /api/events/:slug/challenges`
-   `GET /api/events/:slug/challenges/:challengeSlug`
-   `GET /api/events/:slug/challenges/:challengeSlug/file`

All require authentication and call `getParticipantChallenges()` to
enforce event/registration/progression eligibility.

Challenge detail route only returns details for an unlocked,
mode-available challenge. It never returns `flagHash`.

File download route uses an explicit allowlist:

``` js
const challengeFiles = {
  'challenge-1': {
    path: fileURLToPath(
      new URL('../../uploads/challenges/document.jpg', import.meta.url)
    ),
    filename: 'document.jpg'
  }
}
```

It checks that the challenge exists, is unlocked, and is mode-available.
It sets `Cache-Control: private, no-store` and uses `res.download`.

`server/uploads/` is gitignored. The file currently exists at:

``` text
server/uploads/challenges/document.jpg
```

The challenge file route intentionally rejects while the event is
UPCOMING or the challenge is DRAFT.

## 7. Challenge database models

The Prisma schema already includes these models. No schema migration is
currently required for the planned submission/hint work.

### ChallengeSolve

-   `id`
-   `eventId`
-   `challengeId`
-   `soloRegistrationId?`
-   `squadId?`
-   `submittedByRegistrationId`
-   `pointsAwarded`
-   `solvedAt`
-   Unique constraints prevent duplicate solve per challenge/solo
    registration and challenge/squad.

Exactly one of `soloRegistrationId` and `squadId` is intended to be set.

### ChallengeSubmission

-   `id`
-   `eventId`
-   `challengeId`
-   `registrationId`
-   `squadId?`
-   `submittedFlagHash`
-   `isCorrect`
-   `attemptedAt`

Every attempt should be recorded using a hash, never the plaintext flag.

### ChallengeHint

-   `id`
-   `eventId`
-   `challengeId`
-   `orderNumber`
-   `content`
-   Unique `(challengeId, orderNumber)`.

### HintUnlock

-   `id`
-   `eventId`
-   `hintId`
-   `registrationId`
-   `unlockedAt`
-   Unique `(hintId, registrationId)`.

For team hint unlocks, create unlock records for all current team
members in the same transaction.

### TeamReward

-   `id`
-   `eventId`
-   `solveId`
-   `points`
-   `awardedAt`

### IndividualReward

-   `id`
-   `eventId`
-   `solveId`
-   `registrationId`
-   `points`
-   `awardedAt`

These records preserve the scoring snapshot at solve time.

## 8. Flag hashing

File: `server/src/utils/flag.util.js`

Exports:

``` js
hashFlag(flag)
verifyFlag(submittedFlag, storedHash)
```

Uses HMAC-SHA256 with `FLAG_HMAC_SECRET` and timing-safe comparison.

-   `FLAG_HMAC_SECRET` is stored in `server/.env`.
-   It was generated with `openssl rand -hex 32`.
-   **Do not rotate or change this secret during development**, because
    the existing challenge flag hash depends on it.
-   Normalize submitted flag by trimming whitespace.
-   Do not expose stored hashes or secrets through API responses.
-   Store a hash of each submitted attempt in `ChallengeSubmission`.

## 9. Challenge 1 --- existing content

Challenge record was inserted successfully using:

``` text
server/scripts/create-challenge-1.js
```

Challenge details:

-   Title: `The Forgotten Document`
-   Slug: `challenge-1`
-   Category: `Investigation`
-   Difficulty: `BEGINNER`
-   Mode: `BOTH`
-   Status: `DRAFT`
-   Optional: false
-   Points: 100
-   Sort order: 1

Public description:

> An old document was recovered from an abandoned directory in the
> system.
>
> At first glance, it appears to be an ordinary image. But something
> about it suggests that there's more to discover.
>
> A strange element within the document might lead you somewhere
> unexpected.
>
> 'The truth isn't always in what you see. Sometimes, it's hidden in
> what you overlook.'
>
> Your task: Investigate the recovered document and uncover the
> concealed information.
>
> Recovered file: document.jpg

### Intended solution path

1.  Open `document.jpg`.
2.  Scan the visible QR code.
3.  Follow the QR destination to the intended Street View/map location.
4.  Investigate the surroundings to find the Steghide passphrase.
5.  Extract the embedded file using Steghide.
6.  Read `second_secret.txt` and discover the flag.

The embedded file contains:

``` text
Congrats ! This wasn't easy, right ?

Your first flag : i_use_arch_btw_2026

DM "GOT THE FLAG" on our AWS insta handle or on 8709201948

You will need this flag in future as well.

"Virtual Escape Room ft.BIT"
```

The exact flag is:

``` text
i_use_arch_btw_2026
```

No `PU{}` wrapper.

Three hints already inserted:

1.  `The image contains more than what meets the eye. Pay attention to every element inside it.`
2.  `That QR code isn't there for decoration. Follow where it takes you and investigate your surroundings.`
3.  `You've found the passphrase. Now think about tools that can hide files inside images. Try Steghide.`

**Security / event operations note:** The challenge currently contains a
phone number and asks participants to DM an account. Confirm with
organizers that these contact details and the QR destination are
intended and authorized before publishing. Do not leak the flag in
public challenge descriptions or frontend source.

## 10. Frontend current state

### API client

`client/src/lib/api.js` uses Axios:

-   `baseURL: '/api'`
-   `withCredentials: true`
-   JSON content type.

Vite proxies `/api` to `http://localhost:4000`.

### Auth context

`client/src/context/AuthContext.jsx` provides:

-   `user`
-   `loading`
-   `login`
-   `register`
-   `logout`
-   `refreshUser`

### Routes

`client/src/App.jsx` currently has:

-   `/` --- Home
-   `/login`
-   `/register`
-   `/verify-email`
-   `/dashboard` --- protected route

The challenge routes/UI have not yet been confirmed as implemented.

### Dashboard

File: `client/src/pages/Dashboard.jsx`

The dashboard is working and currently shows:

-   Current event details and status.
-   Participant registration status.
-   Participation mode and study year.
-   Team management when a participant belongs to a team.
-   Team creation and joining forms for participants without a team.
-   Current team name, status, member count, invite code, and members.
-   Leave-team action.

The current dashboard uses `Promise.allSettled()` for event and
registration retrieval, then fetches `/events/:slug/teams/me`.

The current test account `test01@gmail.com` is verified and registered
as a TEAM participant in the `Unknown Operators` team. That team was
shown as FORMING with two members out of four. Do not assume these local
test records are present in another environment.

**The user explicitly said the team-management UI is already correct.
Move on; do not spend more time auditing or rebuilding it.**

### Visual direction

-   Dark charcoal / near-black interface.
-   Restrained amber and green accents.
-   Typography-led, subtle motion.
-   Classified investigation / dossier atmosphere.
-   Inspired by `blackwatchmen.com` and `wyfio.com`.
-   Avoid generic neon hacker-dashboard styling.

Keep the existing CSS and page styling consistent.

## 11. Immediate work remaining --- priority order

### Priority 1: Finish challenge backend

This is the current active milestone.

#### A. Fix locked challenge description exposure

Inspect `server/src/services/challenge.service.js`. If it still returns
`description` for locked or mode-incompatible challenges, omit it unless
both conditions are true:

``` js
unlocked && modeAvailable
```

Do not expose future challenge clues through the list endpoint.

#### B. Implement flag submission

Suggested new file:

``` text
server/src/services/challenge-submission.service.js
```

Suggested endpoint:

``` http
POST /api/events/:slug/challenges/:challengeSlug/submit
Content-Type: application/json

{ "flag": "..." }
```

Requirements:

-   Require authentication.
-   Require event LIVE, active registration, mode availability, and
    challenge unlocked.
-   Validate flag type and maximum length (the flag utility currently
    limits to 256 characters).
-   Verify using `verifyFlag()` and the stored `flagHash`.
-   Record every attempt in `ChallengeSubmission` using a hash, never
    plaintext.
-   Do not reveal the correct flag or stored hash.
-   Return a generic incorrect response for wrong flags.
-   On correct flag, create `ChallengeSolve` and reward records
    atomically.
-   Solo solve: one `IndividualReward` for full points; no `TeamReward`.
-   Team solve: one `TeamReward` for full points and `IndividualReward`
    for each member present at solve time, each
    `floor(points / memberCount)`.
-   Record the submitting registration in `submittedByRegistrationId`.
-   Ensure concurrent correct submissions cannot create duplicate solves
    or duplicate rewards. Use database uniqueness constraints and
    transaction handling; do not rely only on a prior read.
-   If the challenge was already solved, return a clear already-solved
    response without awarding again.
-   Consider a per-user/per-team rate limit to limit brute force.
-   Never include `flagHash`, `submittedFlagHash`, or plaintext
    submitted flags in responses/logs.

#### C. Implement hint APIs

Suggested endpoints:

``` http
GET  /api/events/:slug/challenges/:challengeSlug/hints
POST /api/events/:slug/challenges/:challengeSlug/hints/:hintId/unlock
```

Requirements:

-   Require authentication and the same challenge eligibility checks.
-   Do not reveal locked hint content.
-   Only allow hints to unlock in intended order: hint 1, then hint 2,
    then hint 3.
-   No hint score penalty.
-   Solo unlock creates a `HintUnlock` for the solo registration.
-   Team unlock creates `HintUnlock` rows for all current members,
    atomically.
-   Existing unlocks should be idempotent and should not create
    duplicates.
-   A participant joining later must not receive historical hint
    unlocks.
-   Return unlocked hint content only to participants with an unlock
    record.
-   Do not expose all three hint contents in the initial list response.

#### D. Add abuse protection and test

-   Apply rate limiting to flag submission.
-   Validate input with Zod or existing project conventions.
-   Check error handling and transaction rollback.
-   Test solo and team success paths, wrong flags, duplicate correct
    submissions, concurrent submissions, mode mismatch, locked
    challenge, event not live, and team membership changes.
-   Use a separate development event or controlled test setup. The
    current event is UPCOMING and challenge 1 is DRAFT; challenge APIs
    require LIVE and PUBLISHED. Do not casually alter the actual event
    or challenge status.
-   Do not reset or wipe the database to test.

### Priority 2: Build challenge frontend

After backend endpoints are implemented and tested:

1.  Add protected challenge-list route, e.g. `/events/:slug/challenges`.
2.  Add challenge detail route,
    e.g. `/events/:slug/challenges/:challengeSlug`.
3.  Mission list should show title, category, difficulty, points, mode,
    locked/available/solved state.
4.  Locked missions must not expose descriptions or clues.
5.  Detail view should show description, points, evidence download, flag
    submission, and progressive hints.
6.  Display correct/incorrect/already-solved states clearly.
7.  Refresh progress after successful solve.
8.  Show participant progress and points.
9.  Use existing Axios API client and AuthContext.
10. Preserve the established visual design.

### Priority 3: Leaderboards and progress

-   Team leaderboard based on `TeamReward`.
-   Individual leaderboard based on `IndividualReward`.
-   Keep solo and team rankings distinct.
-   Do not derive individual scores from current team membership; use
    immutable reward rows.
-   Organizer analytics and CSV/Excel export later.

### Priority 4: Organizer/admin functionality

Not implemented/confirmed yet:

-   Admin/organizer role and authorization.
-   Challenge creation/edit/publish/archive interface.
-   Event controls and scheduling.
-   Registration analytics.
-   Challenge attempts, solves, hint usage, and completion analytics.
-   CSV/Excel exports.
-   Team/member moderation.
-   Audit logs and event operations.

Do not expose admin functionality until role-based authorization exists.

### Priority 5: Production hardening and deployment

Before a real event:

-   Add robust CSRF/origin protections for cookie-authenticated
    mutations.
-   Replace in-memory rate limits with a shared store if running
    multiple instances.
-   Add security headers and production cookie configuration checks.
-   Isolate vulnerable challenge apps from the main platform, secrets,
    database, and admin/auth systems.
-   Use HTTPS.
-   Configure production SMTP.
-   Back up database and test recovery.
-   Load test expected event concurrency (initial planning target was
    200--300 concurrent sessions, not a guarantee).
-   Check hosting free-tier sleep, bandwidth, database limits, and cold
    starts.
-   Test the full participant journey on production-like infrastructure.
-   Review privacy and consent for participant data.

## 12. Known environment and configuration details

`server/.env` contains sensitive local configuration and must never be
committed. Expected variables include:

``` env
DATABASE_URL=postgresql://...
APP_URL=http://localhost:5173
FLAG_HMAC_SECRET=...
```

Other SMTP variables may be present depending on local configuration.

The root `.gitignore` includes `server/uploads/`.

PostgreSQL database and role used locally:

-   Database: `project_unknown`
-   Role: `unknown_app`

Prisma version previously reported: `7.10.1`. Prisma 7 uses
`prisma.config.ts` for datasource configuration in this project. Inspect
current config before changing it.

Migrations were previously applied successfully and
`npx prisma migrate status` reported the database up to date. Prisma
Client generation succeeded.

## 13. Existing test data (local development only)

Previously created local test accounts included:

-   `devtest2@example.com`
-   `devtest3@example.com`
-   `test01@gmail.com`

The user has used additional test participants as well. Passwords and
verification tokens should not be copied into this handoff file or
committed to Git.

The dashboard was observed displaying:

``` text
PROJECT UNKNOWN 2026
STATUS: UPCOMING

PARTICIPATION: TEAM
STUDY YEAR: FIRST
STATUS: ACTIVE

TEAM: Unknown Operators
TEAM STATUS: FORMING
MEMBERS: 2/4
```

This confirms the participant dashboard and team display were
functioning in the local environment at that point.

## 14. Useful commands

Run both applications from project root:

``` bash
npm run dev
```

Run only frontend:

``` bash
npm run dev -w client
```

Run only backend:

``` bash
npm run dev -w server
```

Check backend syntax for a file:

``` bash
node --check server/src/routes/challenge.routes.js
```

Check Prisma migration status from the server directory:

``` bash
cd server
npx prisma migrate status
```

Generate Prisma Client after schema changes:

``` bash
npx prisma generate
```

Do not run `migrate reset` or drop tables as a routine debugging step.

## 15. Where to resume

**Resume at Priority 1B: implement challenge flag submission.**

The user has just supplied the Prisma definitions for:

-   `ChallengeSolve`
-   `ChallengeSubmission`
-   `ChallengeHint`
-   `HintUnlock`
-   `TeamReward`
-   `IndividualReward`

The assistant proposed creating:

``` text
server/src/services/challenge-submission.service.js
```

using:

``` bash
touch server/src/services/challenge-submission.service.js
```

No implementation has yet been supplied or confirmed for this file. Do
not assume it exists or is complete.

Before implementing, inspect the current versions of:

-   `server/src/utils/flag.util.js`
-   `server/src/services/challenge.service.js`
-   `server/src/routes/challenge.routes.js`
-   Relevant Prisma relations and any existing rate limiter utilities.

Then implement the submission service and route using the actual schema
and preserve the scoring rules above. After that implement hint
endpoints, test APIs, and build the frontend.

------------------------------------------------------------------------

**Core instruction to the next agent:** Continue from the current
codebase. Do not restart the project, rebuild authentication, rework the
dashboard/team management, or spend time rechecking already-confirmed
features. The next real deliverable is a secure, transaction-safe
challenge submission backend.
