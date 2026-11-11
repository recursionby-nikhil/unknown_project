---
name: project-unknown-builder
description: Engineering guide for building the PROJECT UNKNOWN campus mystery and CTF platform.
---

# PROJECT UNKNOWN Builder Skill

## Product rules
- Support solo participants and teams of 2–4.
- Every participant registers individually with name, email, roll number and study year.
- A participant may belong to only one active squad per event.
- Solo and team leaderboards remain separate.
- Team solves award team points; individual actions must be attributed.

## Architecture
- React + Vite frontend.
- Node.js + Express backend.
- PostgreSQL + Prisma.
- Modular monolith for the platform.
- Separate, isolated challenge services for intentionally vulnerable missions.

## Security
- Hash passwords.
- Use HTTP-only secure cookies.
- Enforce authorization on the server.
- Never trust frontend scores or unlock state.
- Store flag HMAC hashes, not plaintext flags.
- Rate-limit submissions.
- Do not expose student email or roll number publicly.
- Never connect challenge containers to the production database.
- Never target real campus or third-party infrastructure.

## Engineering workflow
- Implement one working vertical slice at a time.
- Validate input with schemas.
- Keep controllers thin and business logic in services.
- Use Prisma migrations.
- Add tests for scoring, team rules, challenge dependencies and authorization.
- Update docs/BUILD_PLAN.md as milestones are completed.
