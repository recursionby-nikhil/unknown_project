# PROJECT UNKNOWN

A campus mystery and capture-the-flag platform. Participants register, join a
solo or team operation, and work through seven connected missions: file
analysis, web recon, authentication, cryptography and forensics.

The platform is a normal PERN application. The intentionally vulnerable
mission services live in `challenges/` and are completely separate from the
platform database and secrets.

> This repository is set up for local development and demos. Read
> [Security notes](#security-notes) before putting it on a public host.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Axios |
| Backend | Node.js, Express, Zod, Helmet, express-rate-limit |
| Database | PostgreSQL, Prisma 7 |
| Auth | Argon2id password hashes, HTTP-only session cookies |
| Mission sandboxes | Plain Node.js HTTP servers (no dependencies) |
| Packaging | npm workspaces |

---

## Repository layout

```text
.
├── client/                 React + Vite frontend
├── server/                 Express API
│   ├── prisma/             Schema and migrations
│   ├── scripts/            Event, mission and smoke-test scripts
│   └── src/                Routes, services, middleware, Prisma client
├── challenges/             Isolated mission sandboxes
│   ├── gateway/            Mission 2
│   ├── northstar/          Mission 3
│   ├── admin/              Mission 4 (deliberately vulnerable)
│   ├── forensics/          Mission 6
│   ├── final/              Mission 7
│   └── assets/             Files served to players
├── docs/                   Build plan, mission design, deployment notes
└── AGENTS.md               Engineering rules
```

---

## Prerequisites

- **Node.js 22.18+ or 24 LTS** (the generated Prisma client is TypeScript and
  uses Node's built-in type stripping)
- **npm 10+**
- **PostgreSQL 14+**
- **Git**
- **Docker + Compose** (optional, for the mission sandboxes)

Check versions:

```bash
node --version
npm --version
psql --version
```

---

## Quick start

### 1. Install dependencies

From the repository root:

```bash
npm install
```

This installs the root, client and server workspaces in one step.

### 2. Create the database

```bash
createdb project_unknown
```

If your PostgreSQL user is not your OS user:

```bash
psql -U postgres -c 'CREATE DATABASE project_unknown;'
```

### 3. Configure the server environment

The API reads `server/.env` (not the root `.env`):

```bash
cp .env.example server/.env
```

Edit `server/.env` and set at least:

```dotenv
PORT=4000
DATABASE_URL="postgresql://postgres:password@localhost:5432/project_unknown?schema=public"
APP_URL="http://localhost:5173"
FLAG_HMAC_SECRET="<64 random characters>"
SESSION_SECRET="<64 random characters>"
```

Generate the two secrets with:

```bash
openssl rand -hex 32
```

Notes:

- `FLAG_HMAC_SECRET` must be at least 32 characters. Once you have seeded
  missions, **do not change it** — every stored flag hash depends on it.
- `SESSION_SECRET` is reserved for future use.
- SMTP is optional. If it is not configured, email verification links are
  printed to the terminal running the API.

### 4. Apply migrations and generate the Prisma client

```bash
cd server
npx prisma migrate deploy
npx prisma generate
```

For schema changes during development, use:

```bash
npx prisma migrate dev --name describe_your_change
```

### 5. Create the event

The app expects one event with the slug `project-unknown-2026`:

```bash
cd server
node scripts/seed-event.mjs
```

This is idempotent and creates the event in `UPCOMING` state (registration
open, missions hidden).

### 6. Seed the seven missions

Still inside `server/`:

```bash
FLAG_VALUE='i_use_arch_btw_2026' node scripts/create-challenge-1.js

export FLAG_CHALLENGE_2='the_gateway_was_never_closed'
export FLAG_CHALLENGE_3='the_records_were_altered'
export FLAG_CHALLENGE_4='the_signature_was_never_checked'
export FLAG_CHALLENGE_5='the_records_remember'
export FLAG_CHALLENGE_6='the_original_operator_was_erased'
export FLAG_CHALLENGE_7='the_truth_was_never_deleted'

for n in 2 3 4 5 6 7; do
  node scripts/upsert-challenge.mjs "scripts/challenges/challenge-$n.mjs"
done
```

Only the HMAC of each flag is stored. The plaintext values above are the demo
flags already used by the mission content in `docs/MISSIONS_2-7.md`.

`upsert-challenge.mjs` is safe to re-run. `create-challenge-1.js` refuses to
run if mission 1 already exists, which is harmless.

The missions are created as `DRAFT`. They become visible when the event goes
live (see the [first-run walkthrough](#first-run-walkthrough)).

### 7. Start the app

From the repository root:

```bash
npm run dev
```

| Service | URL |
|---|---|
| Frontend | <http://localhost:5173> |
| API | <http://localhost:4000> |
| Health check | <http://localhost:4000/api/health> |

`npm run dev` runs the API and Vite together. The Vite dev server proxies
`/api` to port `4000`.

---

## First-run walkthrough

The platform separates **account registration** from **event registration**.

1. Open <http://localhost:5173> and create an account.
   Passwords must be at least 12 characters.
2. Check the terminal running the API. With SMTP unset, it prints:
   `--- EMAIL VERIFICATION ---` followed by a verification URL.
3. Open that URL to verify the account, then log in.
4. On the dashboard, register for the event with a roll number and study year.
   Event registration only works while the event is `UPCOMING`.
5. Make the event live and publish the missions:

   ```bash
   cd server
   node scripts/set-event-state.mjs live
   ```

6. Open **Missions** from the dashboard.

Mission 1 is unlocked immediately. Each main mission unlocks only after the
previous one is solved. To add another participant after the event is live:

```bash
cd server
node scripts/set-event-state.mjs open    # registration open, missions hidden
# register the new account in the UI
node scripts/set-event-state.mjs live    # missions playable again
```

Neither command deletes accounts, teams, solves or rewards.

---

## Running the mission sandboxes

Missions 2, 3, 4, 6 and 7 need their sandbox services running. Missions 1 and 5
are file-only and are served by the platform API.

### Option A — Docker Compose (recommended)

```bash
cd challenges

FLAG_CHALLENGE_2='the_gateway_was_never_closed' \
FLAG_CHALLENGE_3='the_records_were_altered' \
FLAG_CHALLENGE_4='the_signature_was_never_checked' \
FLAG_CHALLENGE_6='the_original_operator_was_erased' \
FLAG_CHALLENGE_7='the_truth_was_never_deleted' \
FINAL_ACCESS_KEY='DKDtUnsO' \
docker compose up --build
```

| Sandbox | URL |
|---|---|
| Gateway decoy | <http://localhost:8080> |
| Gateway archive | <http://localhost:2026> |
| Northstar | <http://localhost:3000> |
| Admin portal | <http://localhost:4001> |
| Forensics portal | <http://localhost:4002> |
| Final archive | <http://localhost:4003> |

Each container is read-only, drops all capabilities, runs as non-root and sits
on an internal Docker network.

### Option B — run each sandbox directly

Use a separate terminal per service:

```bash
cd challenges/gateway
FLAG_CHALLENGE_2='the_gateway_was_never_closed' node server.js
```

```bash
cd challenges/northstar
FLAG_CHALLENGE_3='the_records_were_altered' node server.js
```

```bash
cd challenges/admin
FLAG_CHALLENGE_4='the_signature_was_never_checked' node server.js
```

```bash
cd challenges/forensics
FLAG_CHALLENGE_6='the_original_operator_was_erased' node server.js
```

```bash
cd challenges/final
FLAG_CHALLENGE_7='the_truth_was_never_deleted' \
FINAL_ACCESS_KEY='DKDtUnsO' \
node server.js
```

The sandboxes have no dependencies, so `npm install` is not needed inside
`challenges/`.

---

## Demo flags

These are the development values used by the seeded mission content and the
commands above. They are **not** secrets for a real event.

| Mission | Flag |
|---|---|
| 1 — The Forgotten Document | `i_use_arch_btw_2026` |
| 2 — The Hidden Gateway | `the_gateway_was_never_closed` |
| 3 — The Forgotten Directory | `the_records_were_altered` |
| 4 — The Administrator | `the_signature_was_never_checked` |
| 5 — The Encrypted Transmission | `the_records_remember` |
| 6 — The Missing Records | `the_original_operator_was_erased` |
| 7 — The Final Archive | `the_truth_was_never_deleted` |

The final archive access key derived from the first six flags is:

```text
DKDtUnsO
```

If you change the demo flags, either recompute the key or set
`FINAL_ACCESS_KEY` to any 8-character Base62 value when starting the final
sandbox.

The mission 4 admin portal guest login is:

```text
username: archive_operator
password: reading-room-2018
```

Scoring: every hint costs 10% of that mission's award. Solo solves award
individual points. Team solves award team points and split individual rewards,
with every submission attributed to the participant who submitted it.

---

## Useful commands

Run from the repository root unless noted.

| Command | What it does |
|---|---|
| `npm run dev` | Start API and frontend together |
| `npm run dev:server` | Start only the API |
| `npm run dev:client` | Start only the frontend |
| `npm run smoke:challenges -w server` | End-to-end API smoke test (API must be running) |
| `cd server && node scripts/seed-event.mjs` | Create the event idempotently |
| `cd server && node scripts/set-event-state.mjs status` | Show event, challenge and progress counts |
| `cd server && node scripts/set-event-state.mjs open` | Event `UPCOMING`, challenges hidden |
| `cd server && node scripts/set-event-state.mjs live` | Event `LIVE`, draft challenges published |
| `cd server && node scripts/set-event-state.mjs reset-progress --yes` | Delete solves, rewards, submissions and hint unlocks |
| `cd server && npx prisma studio` | Browse the database |
| `cd server && npx prisma migrate dev` | Create and apply a new migration |

The smoke test creates its own temporary event, users and challenges, then
deletes them when it finishes.

---

## API overview

All routes are under `/api`.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Service health |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Start a session |
| `POST` | `/auth/logout` | End the current session |
| `GET` | `/auth/me` | Current user |
| `POST` | `/auth/verify-email` | Verify an email token |
| `GET` | `/events/:slug` | Public event details |
| `POST` | `/events/:slug/register` | Register for the event |
| `GET` | `/events/:slug/registration` | Current event registration |
| `POST` | `/events/:slug/teams` | Create a team |
| `POST` | `/events/:slug/teams/join` | Join or switch team by invite code |
| `POST` | `/events/:slug/teams/leave` | Leave the current team |
| `GET` | `/events/:slug/teams/me` | Current team and membership |
| `GET` | `/events/:slug/challenges` | Mission list and progression |
| `GET` | `/events/:slug/challenges/:challengeSlug` | Mission detail |
| `GET` | `/events/:slug/challenges/:challengeSlug/files/:name` | Download a mission file |
| `POST` | `/events/:slug/challenges/:challengeSlug/submit` | Submit a flag |
| `GET` | `/events/:slug/challenges/:challengeSlug/hints` | Hint state |
| `POST` | `/events/:slug/challenges/:challengeSlug/hints/:hintId/unlock` | Unlock a hint |

All authorization and progression checks happen on the server. The client
never supplies its own score, role, team ID or unlock state.

---

## Security notes

- `server/.env` is gitignored. Never commit it.
- Passwords are hashed with Argon2id. Sessions use HTTP-only cookies.
- Flags are stored only as HMAC-SHA256 hashes. Plaintext flags exist only in
  the seed commands, the sandbox environment and the demo documentation.
- `FLAG_HMAC_SECRET` must stay stable after seeding. Rotating it makes every
  existing flag hash unverifiable.
- Do not change a flag after participants have solved it. Solves and rewards
  are immutable.
- The mission sandboxes in `challenges/` are **intentionally vulnerable**.
  Keep them isolated, never connect them to the platform database, and never
  expose the admin portal to the public internet.
- This project must never scan or target real campus or third-party
  infrastructure.
- The demo flags and solutions are documented in `docs/`. Keep the repository
  private if you plan to run a real event, and replace the flags before launch.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Can't reach database server` / Prisma `P1001` | PostgreSQL is not running, or `DATABASE_URL` is wrong |
| `FLAG_HMAC_SECRET is missing or too short` | Set a 32+ character value in `server/.env` |
| `Cannot find module .../generated/prisma/client.ts` | Run `npx prisma generate` in `server/` and use Node 22.18+ |
| Verification email never arrives | With SMTP unset, the link is printed in the API terminal |
| `Event registration is not currently open` | Run `node scripts/set-event-state.mjs open`, register, then `live` |
| `This event is not currently live` | Run `node scripts/set-event-state.mjs live` |
| `Complete the previous challenges to unlock this one` | Missions unlock strictly in order; solve mission 1 first |
| `This challenge is not available in your participation mode` | Mode-specific missions only apply to solo or team play |
| Port already in use | Stop the other process or change `PORT` / the sandbox port |
| Frontend loads but API calls fail | Confirm the API is on port `4000`; Vite proxies `/api` to it |

---

## Further documentation

- [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md) — milestone checklist
- [`docs/MISSIONS_2-7.md`](docs/MISSIONS_2-7.md) — mission design and solutions
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — production deployment checklist
- [`challenges/README.md`](challenges/README.md) — sandbox behavior and isolation
- [`AGENTS.md`](AGENTS.md) — engineering rules
