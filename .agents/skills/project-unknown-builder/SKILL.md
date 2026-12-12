---
name: project-unknown-builder
description: Engineering guide for building the PROJECT UNKNOWN campus mystery and CTF platform.
---

# PROJECT UNKNOWN Builder Skill

## Product rules
- The event is individual-only. Do not add teams, squads or shared progress.
- Every participant registers individually with name, email, roll number and study year.
- One participant has one active registration per event.
- Rank participants on a single individual leaderboard.
- Every solve, submission, hint unlock and reward belongs to one participant.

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
- Add tests for scoring, individual attribution, challenge dependencies and authorization.
- Update docs/BUILD_PLAN.md as milestones are completed.
