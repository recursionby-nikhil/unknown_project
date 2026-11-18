-- DropForeignKey
ALTER TABLE "TeamChange" DROP CONSTRAINT "TeamChange_fromSquadId_fkey";

-- DropForeignKey
ALTER TABLE "TeamChange" DROP CONSTRAINT "TeamChange_toSquadId_fkey";

-- AddForeignKey
ALTER TABLE "TeamChange" ADD CONSTRAINT "TeamChange_fromSquadId_eventId_fkey" FOREIGN KEY ("fromSquadId", "eventId") REFERENCES "Squad"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamChange" ADD CONSTRAINT "TeamChange_toSquadId_eventId_fkey" FOREIGN KEY ("toSquadId", "eventId") REFERENCES "Squad"("id", "eventId") ON DELETE RESTRICT ON UPDATE CASCADE;
