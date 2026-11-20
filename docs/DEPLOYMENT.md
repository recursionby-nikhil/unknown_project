# Deployment checklist (final pass)

> **Status: deferred.** Everything below runs once, after missions 1–7 are built.
> None of it blocks development, and none of it changes challenge logic — only
> where the services live and what URL the briefings advertise.

## 1. Per-challenge invariants (already true for 1–6)

Every mission must satisfy these before it counts as built:

- [ ] Sandbox in `challenges/<name>`, zero dependencies, in-memory routes only.
- [ ] No filesystem, database or platform secret access.
- [ ] Flag read from `FLAG_CHALLENGE_N`; only the HMAC is stored.
- [ ] Seeded `PUBLISHED` with 3 hints and the correct `sortOrder`.
- [ ] Chain test passes: locked before the previous mission, unlocked after.
- [ ] Flag accepted end-to-end; a near-miss variant rejected.
- [ ] `docs/MISSIONS_2-7.md` section matches what was built.
- [ ] Committed.

## 2. Hosting (once, at the end)

- [ ] Choose hostnames for the sandboxes:
  - gateway: `:8080` decoy + `:2026` archive
  - northstar: `:3000` (or `443` behind a proxy)
  - admin (mission 4): own container, never on the platform host
  - forensics (mission 6): own container, port `4002`, browser-only
  - final (mission 7): own container, port `4003`, browser-only finale
- [ ] Build and start everything: `cd challenges && docker compose up --build`.
  - [ ] Confirm read-only, `cap_drop: ALL`, non-root, internal network.
  - [ ] Confirm only the published ports are reachable.
- [ ] Put a TLS-terminating proxy in front if participants need `https://`.
- [ ] Rate limit at the edge. The only in-service caps are the mission 6 recovery
      console and the mission 7 archive; both limit failed attempts per address.
- [ ] Keep sandboxes off the platform database host and off the platform network.

## 3. Re-seed with real URLs

Descriptions and hints are seeded text, so this is a re-run, not a code change:

```bash
cd server

GATEWAY_URL='http://gateway.example.edu:8080' \
FLAG_CHALLENGE_2='...' \
  node scripts/upsert-challenge.mjs scripts/challenges/challenge-2.mjs --publish

NORTHSTAR_URL='https://northstar.example.edu' \
FLAG_CHALLENGE_3='...' \
  node scripts/upsert-challenge.mjs scripts/challenges/challenge-3.mjs --publish

ADMIN_URL='https://admin.example.edu' \
FLAG_CHALLENGE_4='...' \
  node scripts/upsert-challenge.mjs scripts/challenges/challenge-4.mjs --publish

FLAG_CHALLENGE_5='...' \
  node scripts/upsert-challenge.mjs scripts/challenges/challenge-5.mjs --publish

FORENSICS_URL='https://forensics.example.edu' \
FLAG_CHALLENGE_6='...' \
  node scripts/upsert-challenge.mjs scripts/challenges/challenge-6.mjs --publish

FINAL_URL='https://final.example.edu' \
FLAG_CHALLENGE_7='...' \
  node scripts/upsert-challenge.mjs scripts/challenges/challenge-7.mjs --publish
```

Mission 5 has no host, so only its flag needs re-seeding. Missions 6 and 7 need
both their flag and their portal URL. If any of flags 1–6 change, re-derive the
mission 7 access key (`FINAL_ACCESS_KEY`, default `DKDtUnsO`) before restarting
the `final` container. Challenge attachments
are committed under `challenges/assets/` and are read directly by the API, so no
upload volume or copy step is required.

- [ ] Mission 2 briefing links to the decoy port, not the archive port.
- [ ] Mission 3 briefing links to the site root.
- [ ] Mission 4 briefing links to the portal and still carries the guest password.
- [ ] Mission 6 briefing links to the forensic portal, and `GET /recovered` on it
      still returns `404`.
- [ ] Mission 7 briefing links to the final archive, and `GET /document` on it
      still returns `404`.
- [ ] Every hint that names a URL matches the deployed host.

## 4. Verification on the real hosts

- [ ] Create a throwaway participant; solve 1 → 7 in order.
- [ ] Check each unlock happens only after the previous solve.
- [ ] Check every flag in the briefings is the deployed one.
- [ ] Check a wrong flag is rejected on every mission.
- [ ] Remove the throwaway participant, solves and rewards.
- [ ] Confirm no plaintext flag exists in the database or the repo.

## 5. Launch state

- [ ] `node scripts/set-event-state.mjs status` shows `LIVE`.
- [ ] All seven challenges `PUBLISHED` with the intended points.
- [ ] Leaderboards show no test data.
- [ ] Reset progress only if this is still pre-launch:
      `node scripts/set-event-state.mjs reset-progress --yes`.

## Never do once participants have started

- **Change a flag.** Solves and rewards are immutable; the stored hash is the only
  answer the platform knows. Changing it makes an already-solved challenge
  unsolvable and leaves the leaderboard inconsistent.
- **Rotate `FLAG_HMAC_SECRET`.** Every stored flag hash becomes unverifiable.
- **Delete a challenge that has solves** (the schema blocks it, but do not try).
- **Re-point a briefing at a different host** without re-testing the solve path.

## Current deferred items

| Item | State |
|---|---|
| Gateway host | `http://localhost:8080` placeholder |
| Northstar host | `http://localhost:3000` placeholder |
| Container images | compose config validated; never built on this machine (Docker socket permission denied) |
| TLS / rate limiting | not implemented, documented in `challenges/README.md` |
| Mission 4–7 hosts | not chosen yet |
