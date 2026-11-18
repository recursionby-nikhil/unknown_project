-- CreateEnum
CREATE TYPE "ChallengeMode" AS ENUM ('SOLO', 'TEAM', 'BOTH');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ChallengeDifficulty" AS ENUM ('BEGINNER', 'EASY', 'MEDIUM', 'HARD');

-- CreateTable
CREATE TABLE "Challenge" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "difficulty" "ChallengeDifficulty" NOT NULL DEFAULT 'BEGINNER',
    "mode" "ChallengeMode" NOT NULL DEFAULT 'BOTH',
    "status" "ChallengeStatus" NOT NULL DEFAULT 'DRAFT',
    "points" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "flagHash" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeSolve" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "soloRegistrationId" TEXT,
    "squadId" TEXT,
    "submittedByRegistrationId" TEXT NOT NULL,
    "pointsAwarded" INTEGER NOT NULL,
    "solvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChallengeSolve_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeSubmission" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "squadId" TEXT,
    "submittedFlagHash" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChallengeSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeHint" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "orderNumber" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChallengeHint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HintUnlock" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "hintId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HintUnlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamReward" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "solveId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamReward_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IndividualReward" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "solveId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IndividualReward_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Challenge_eventId_status_sortOrder_idx" ON "Challenge"("eventId", "status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Challenge_eventId_slug_key" ON "Challenge"("eventId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Challenge_id_eventId_key" ON "Challenge"("id", "eventId");

-- CreateIndex
CREATE INDEX "ChallengeSolve_eventId_solvedAt_idx" ON "ChallengeSolve"("eventId", "solvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeSolve_challengeId_soloRegistrationId_key" ON "ChallengeSolve"("challengeId", "soloRegistrationId");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeSolve_challengeId_squadId_key" ON "ChallengeSolve"("challengeId", "squadId");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeSolve_id_eventId_key" ON "ChallengeSolve"("id", "eventId");

-- CreateIndex
CREATE INDEX "ChallengeSubmission_challengeId_registrationId_attemptedAt_idx" ON "ChallengeSubmission"("challengeId", "registrationId", "attemptedAt");

-- CreateIndex
CREATE INDEX "ChallengeSubmission_eventId_attemptedAt_idx" ON "ChallengeSubmission"("eventId", "attemptedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeHint_challengeId_orderNumber_key" ON "ChallengeHint"("challengeId", "orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeHint_id_eventId_key" ON "ChallengeHint"("id", "eventId");

-- CreateIndex
CREATE INDEX "HintUnlock_registrationId_unlockedAt_idx" ON "HintUnlock"("registrationId", "unlockedAt");

-- CreateIndex
CREATE UNIQUE INDEX "HintUnlock_hintId_registrationId_key" ON "HintUnlock"("hintId", "registrationId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamReward_solveId_key" ON "TeamReward"("solveId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamReward_solveId_eventId_key" ON "TeamReward"("solveId", "eventId");

-- CreateIndex
CREATE INDEX "IndividualReward_registrationId_awardedAt_idx" ON "IndividualReward"("registrationId", "awardedAt");

-- CreateIndex
CREATE UNIQUE INDEX "IndividualReward_solveId_registrationId_key" ON "IndividualReward"("solveId", "registrationId");

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSolve" ADD CONSTRAINT "ChallengeSolve_challengeId_eventId_fkey" FOREIGN KEY ("challengeId", "eventId") REFERENCES "Challenge"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSolve" ADD CONSTRAINT "ChallengeSolve_soloRegistrationId_eventId_fkey" FOREIGN KEY ("soloRegistrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSolve" ADD CONSTRAINT "ChallengeSolve_squadId_eventId_fkey" FOREIGN KEY ("squadId", "eventId") REFERENCES "Squad"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSolve" ADD CONSTRAINT "ChallengeSolve_submittedByRegistrationId_eventId_fkey" FOREIGN KEY ("submittedByRegistrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSubmission" ADD CONSTRAINT "ChallengeSubmission_challengeId_eventId_fkey" FOREIGN KEY ("challengeId", "eventId") REFERENCES "Challenge"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSubmission" ADD CONSTRAINT "ChallengeSubmission_registrationId_eventId_fkey" FOREIGN KEY ("registrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeSubmission" ADD CONSTRAINT "ChallengeSubmission_squadId_eventId_fkey" FOREIGN KEY ("squadId", "eventId") REFERENCES "Squad"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeHint" ADD CONSTRAINT "ChallengeHint_challengeId_eventId_fkey" FOREIGN KEY ("challengeId", "eventId") REFERENCES "Challenge"("id", "eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HintUnlock" ADD CONSTRAINT "HintUnlock_hintId_eventId_fkey" FOREIGN KEY ("hintId", "eventId") REFERENCES "ChallengeHint"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HintUnlock" ADD CONSTRAINT "HintUnlock_registrationId_eventId_fkey" FOREIGN KEY ("registrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamReward" ADD CONSTRAINT "TeamReward_solveId_eventId_fkey" FOREIGN KEY ("solveId", "eventId") REFERENCES "ChallengeSolve"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndividualReward" ADD CONSTRAINT "IndividualReward_solveId_eventId_fkey" FOREIGN KEY ("solveId", "eventId") REFERENCES "ChallengeSolve"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndividualReward" ADD CONSTRAINT "IndividualReward_registrationId_eventId_fkey" FOREIGN KEY ("registrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A challenge solve must belong to exactly one participant type.
ALTER TABLE "ChallengeSolve"
ADD CONSTRAINT "ChallengeSolve_exactly_one_solver_check"
CHECK (
    (
        "soloRegistrationId" IS NOT NULL
        AND "squadId" IS NULL
    )
    OR
    (
        "soloRegistrationId" IS NULL
        AND "squadId" IS NOT NULL
    )
);

-- Challenge points must be positive.
ALTER TABLE "Challenge"
ADD CONSTRAINT "Challenge_points_positive_check"
CHECK ("points" > 0);

-- Awarded solve points must be positive.
ALTER TABLE "ChallengeSolve"
ADD CONSTRAINT "ChallengeSolve_points_positive_check"
CHECK ("pointsAwarded" > 0);

-- Only three progressive hints are allowed.
ALTER TABLE "ChallengeHint"
ADD CONSTRAINT "ChallengeHint_order_check"
CHECK ("orderNumber" BETWEEN 1 AND 3);

ALTER TABLE "TeamReward"
ADD CONSTRAINT "TeamReward_points_positive_check"
CHECK ("points" > 0);

ALTER TABLE "IndividualReward"
ADD CONSTRAINT "IndividualReward_points_nonnegative_check"
CHECK ("points" >= 0);

ALTER TABLE "Challenge"
ADD COLUMN "isOptional" BOOLEAN NOT NULL DEFAULT false;