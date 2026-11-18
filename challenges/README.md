# Challenge sandboxes

Isolated services for missions that are meant to be probed. They are separate
from the platform: no PostgreSQL, no platform credentials, no shared network.

| Service | Mission | Ports |
|---|---|---|
| `gateway` | Mission 2 — The Hidden Gateway | `8080` (decoy), `2026` (archive) |
| `northstar` | Mission 3 — The Forgotten Directory | `3000` |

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

## Run isolated in Docker

```bash
cd challenges
FLAG_CHALLENGE_2='...' FLAG_CHALLENGE_3='...' docker compose up --build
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
- Content is fictional. Never reference real campus systems, staff or students.

## Production notes

- Publish these ports on a host that is **not** the platform database host.
- Set each `FLAG_CHALLENGE_*` to the same value used when seeding the platform
  challenge (`server/scripts/challenges/challenge-*.mjs`).
- When the sites get real hostnames, seed the mission descriptions with
  `GATEWAY_URL` / `NORTHSTAR_URL` so the briefing links match.
- Put a TLS-terminating proxy in front if participants need `https://`.
- Rate limit at the edge; the services do no request throttling themselves.
