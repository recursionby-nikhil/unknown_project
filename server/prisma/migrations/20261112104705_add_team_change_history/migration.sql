-- CreateEnum
CREATE TYPE "TeamChangeType" AS ENUM ('JOINED', 'LEFT', 'SWITCHED');

-- CreateTable
CREATE TABLE "TeamChange" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "fromSquadId" TEXT,
    "toSquadId" TEXT,
    "type" "TeamChangeType" NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeamChange_registrationId_changedAt_idx" ON "TeamChange"("registrationId", "changedAt");

-- CreateIndex
CREATE INDEX "TeamChange_eventId_changedAt_idx" ON "TeamChange"("eventId", "changedAt");

-- CreateIndex
CREATE INDEX "TeamChange_fromSquadId_idx" ON "TeamChange"("fromSquadId");

-- CreateIndex
CREATE INDEX "TeamChange_toSquadId_idx" ON "TeamChange"("toSquadId");

-- AddForeignKey
ALTER TABLE "TeamChange" ADD CONSTRAINT "TeamChange_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamChange" ADD CONSTRAINT "TeamChange_registrationId_eventId_fkey" FOREIGN KEY ("registrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamChange" ADD CONSTRAINT "TeamChange_fromSquadId_fkey" FOREIGN KEY ("fromSquadId") REFERENCES "Squad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamChange" ADD CONSTRAINT "TeamChange_toSquadId_fkey" FOREIGN KEY ("toSquadId") REFERENCES "Squad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
