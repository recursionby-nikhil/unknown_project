# Challenge sandboxes

Isolated services for missions that are meant to be probed. They are separate
from the platform: no PostgreSQL, no platform credentials, no shared network.

| Service | Mission | Ports |
|---|---|---|
| `gateway` | Mission 2 — The Hidden Gateway | `8080` (decoy), `2026` (archive) |
| `northstar` | Mission 3 — The Forgotten Directory | `3000` |
| `admin` | Mission 4 — The Administrator | `4001` |
| `forensics` | Mission 6 — The Missing Records | `4002` |

## Run locally

### Mission 2 — gateway

```bash
cd challenges/gateway
FLAG_CHALLENGE_2='your_flag_here' node server.js
```

The decoy answers on <http://localhost:8080> with:

> You need to find another way to enter this challenge, the path leads to
> current year.

The archive node is on <http://localhost:2026>. It lists records 001–003;
`record004` is not listed but exists. The node answers on any path, so a player
who changes only the port in the platform URL still lands on the index — the
`archive` query parameter is the only thing it reads.

### Mission 3 — northstar

```bash
cd challenges/northstar
FLAG_CHALLENGE_3='your_flag_here' node server.js
```

The site is on <http://localhost:3000>. The intended path is `/robots.txt` →
`/archive/old-records/` → `record_03.txt`; that directory is not linked from the
navigation. `/archive/old-records` without the trailing slash resolves to the
same page.

### Mission 4 — admin portal

```bash
cd challenges/admin
FLAG_CHALLENGE_4='your_flag_here' node server.js
```

The portal is on <http://localhost:4001>. Sign in as `archive_operator` with
password `reading-room-2018` (override with `GUEST_PASSWORD`). The dashboard
exposes the session token and a rebuild/restore tool; `/admin` is restricted to
`role: admin`.

This service is **deliberately vulnerable**:

- The administrator route decodes the token payload and never verifies the
  signature.
- `POST /session/restore` accepts any well-formed token and sets it as the
  session cookie.

Both are the planted bug for the challenge. Do not fix them, and never reuse this
code, its cookie name or its session logic anywhere outside this sandbox.

### Mission 6 — forensics portal

```bash
cd challenges/forensics
FLAG_CHALLENGE_6='your_flag_here' node server.js
```

The portal is on <http://localhost:4002>. It presents an incident report, the
three evidence files, an archive snapshot, a worksheet and a backup repository.

The intended path is: correlate the access log and modification history to find
`system_admin`, see that `RECORD_025` is missing in the snapshot, then enter its
numeric identifier (`025`) in the recovery console. Only a successful POST to
`/recover` renders the recovered record containing the flag. `GET /recovered`
returns `404`, and no other page, backup listing or static asset contains it.

The console accepts the numeric identifier only; the backup filename
(`record_025.bak`) is not a recovery reference. Failed attempts are capped per
address as a minimal anti-guessing safeguard.

## Run isolated in Docker

```bash
cd challenges
FLAG_CHALLENGE_2='...' FLAG_CHALLENGE_3='...' FLAG_CHALLENGE_4='...' \
FLAG_CHALLENGE_6='...' docker compose up --build
```

Each container is read-only, drops all capabilities, runs as non-root and sits on
an internal network. Only the published ports are reachable.

## Design rules for these services

- Flags come from the environment. They are never written into the image or repo.
- Pages and records are fixed in-memory maps. No filesystem reads, no database,
  no shell, no static-file serving.
- User input is only ever used as a lookup key, never reflected into a page.
  There is no query handling on `northstar` at all.
- Unknown methods return `405`; unknown paths return `404` without echoing the
  requested path.
- `admin` is intentionally vulnerable by design (see its section). It still must
  never touch the platform database, platform cookies or platform secrets.
- `forensics` has no authentication and no cookies. The flag appears only in the
  response to a successful recovery reference.
- Content is fictional. Never reference real campus systems, staff or students.

## Production notes

- Publish these ports on a host that is **not** the platform database host.
- Give the admin portal its **own hostname**, not just its own port: browser
  cookies are scoped by host, not port, so a shared host would send the
  platform's `pu_session` cookie to the sandbox on every request. The portal only
  ever reads `northstar_admin_session`, but isolation should not rely on that.
- Set `SECURE_COOKIES=1` on the admin portal when it is served over HTTPS.
- Set each `FLAG_CHALLENGE_*` to the same value used when seeding the platform
  challenge (`server/scripts/challenges/challenge-*.mjs`).
- When the sites get real hostnames, seed the mission descriptions with
  `GATEWAY_URL` / `NORTHSTAR_URL` / `ADMIN_URL` / `FORENSICS_URL` so the briefing
  links match.
- Put a TLS-terminating proxy in front if participants need `https://`.
- Rate limit at the edge. The services do no general request throttling; the
  forensics portal only caps failed recovery references.
