-- Convert PROJECT UNKNOWN from solo/team participation to individual-only play.
--
-- Data notes (read before applying to a database with existing event data):
--
--   * No EventRegistration, ChallengeSolve, ChallengeSubmission, HintUnlock
--     or IndividualReward row is deleted. Registrations keep their roll
--     number, study year and status; every existing registration simply
--     becomes an individual registration because participationMode is gone.
--   * Team ChallengeSolve rows have no soloRegistrationId. This migration
--     reassigns each one to the participant who submitted the flag
--     (submittedByRegistrationId), so no solve is discarded.
--   * ChallengeSubmission rows already carry the submitting individual's
--     registrationId. Only the redundant squadId is removed.
--   * HintUnlock and IndividualReward rows already belong to individual
--     registrations and are preserved unchanged.
--   * Team-only structures are intentionally removed and cannot be restored
--     from the database after this migration: Squad, SquadMember, TeamChange
--     and TeamReward. If team names, membership history or old team totals
--     are needed for reporting, export them first, for example:
--
--       COPY "TeamReward" TO '/tmp/team-rewards.csv' CSV HEADER;
--       COPY "Squad" TO '/tmp/squads.csv' CSV HEADER;
--       COPY "SquadMember" TO '/tmp/squad-members.csv' CSV HEADER;
--       COPY "TeamChange" TO '/tmp/team-changes.csv' CSV HEADER;
--
--   * Challenge.mode is removed, so every published challenge is available
--     to every individually registered participant. Challenge progression
--     (main chain sequential, optional independent) is unchanged.
--   * If a participant already has both an individual and a team solve for
--     the same challenge, the new uniqueness rule cannot be applied without
--     choosing one. The guard below stops the migration with a clear error
--     instead of silently deleting or merging a solve.

-- Abort before any destructive change if a pending duplicate would violate
-- the individual-only solve uniqueness rule.
DO $$
DECLARE
  conflict_count integer;
BEGIN
  SELECT COUNT(*) INTO conflict_count
  FROM (
    SELECT
      "challengeId",
      COALESCE("soloRegistrationId", "submittedByRegistrationId") AS registration_id
    FROM "ChallengeSolve"
    GROUP BY 1, 2
    HAVING COUNT(*) > 1
  ) AS conflicts;

  IF conflict_count > 0 THEN
    RAISE EXCEPTION
      'Cannot convert to individual participation: % challenge/registration pair(s) have more than one solve. Resolve duplicate solves manually before re-running this migration.',
      conflict_count;
  END IF;
END $$;

-- ChallengeSolve: replace the nullable solo/team pair with one required
-- individual registration.
ALTER TABLE "ChallengeSolve"
  DROP CONSTRAINT IF EXISTS "ChallengeSolve_exactly_one_solver_check";

ALTER TABLE "ChallengeSolve"
  DROP CONSTRAINT IF EXISTS "ChallengeSolve_soloRegistrationId_eventId_fkey";

DROP INDEX IF EXISTS "ChallengeSolve_challengeId_soloRegistrationId_key";

ALTER TABLE "ChallengeSolve"
  RENAME COLUMN "soloRegistrationId" TO "registrationId";

UPDATE "ChallengeSolve"
SET "registrationId" = "submittedByRegistrationId"
WHERE "registrationId" IS NULL;

ALTER TABLE "ChallengeSolve"
  ALTER COLUMN "registrationId" SET NOT NULL;

CREATE UNIQUE INDEX "ChallengeSolve_challengeId_registrationId_key"
  ON "ChallengeSolve"("challengeId", "registrationId");

ALTER TABLE "ChallengeSolve"
  ADD CONSTRAINT "ChallengeSolve_registrationId_eventId_fkey"
  FOREIGN KEY ("registrationId", "eventId")
  REFERENCES "EventRegistration"("id", "eventId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- The submitting registration is now always the solve owner.
ALTER TABLE "ChallengeSolve"
  DROP CONSTRAINT IF EXISTS "ChallengeSolve_submittedByRegistrationId_eventId_fkey";

ALTER TABLE "ChallengeSolve"
  DROP COLUMN IF EXISTS "submittedByRegistrationId";

-- ChallengeSolve: remove team ownership.
ALTER TABLE "ChallengeSolve"
  DROP CONSTRAINT IF EXISTS "ChallengeSolve_squadId_eventId_fkey";

DROP INDEX IF EXISTS "ChallengeSolve_challengeId_squadId_key";

ALTER TABLE "ChallengeSolve"
  DROP COLUMN IF EXISTS "squadId";

-- Challenge: remove solo/team/both challenge modes. Every published
-- challenge is available to every individually registered participant.
ALTER TABLE "Challenge"
  DROP COLUMN IF EXISTS "mode";

-- ChallengeSubmission: every attempt already belongs to the submitting
-- individual registration.
ALTER TABLE "ChallengeSubmission"
  DROP CONSTRAINT IF EXISTS "ChallengeSubmission_squadId_eventId_fkey";

ALTER TABLE "ChallengeSubmission"
  DROP COLUMN IF EXISTS "squadId";

-- EventRegistration: individuals no longer choose a participation mode.
DROP INDEX IF EXISTS "EventRegistration_eventId_participationMode_idx";

ALTER TABLE "EventRegistration"
  DROP COLUMN IF EXISTS "participationMode";

-- Remove team-only tables. TeamReward must go before the final report of old
-- team totals; see the note at the top of this migration.
DROP TABLE IF EXISTS "TeamReward";
DROP TABLE IF EXISTS "TeamChange";
DROP TABLE IF EXISTS "SquadMember";
DROP TABLE IF EXISTS "Squad";

-- Remove team-only enums.
DROP TYPE IF EXISTS "TeamChangeType";
DROP TYPE IF EXISTS "SquadStatus";
DROP TYPE IF EXISTS "ParticipationMode";
DROP TYPE IF EXISTS "ChallengeMode";
