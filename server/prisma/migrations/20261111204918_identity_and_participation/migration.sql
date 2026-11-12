/*
  Warnings:

  - A unique constraint covering the columns `[id,eventId]` on the table `Squad` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[registrationId,eventId]` on the table `SquadMember` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `eventId` to the `SquadMember` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "SquadMember" DROP CONSTRAINT "SquadMember_registrationId_fkey";

-- DropForeignKey
ALTER TABLE "SquadMember" DROP CONSTRAINT "SquadMember_squadId_fkey";

-- DropIndex
DROP INDEX "SquadMember_squadId_idx";

-- AlterTable
ALTER TABLE "SquadMember" ADD COLUMN     "eventId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Squad_id_eventId_key" ON "Squad"("id", "eventId");

-- CreateIndex
CREATE INDEX "SquadMember_squadId_eventId_idx" ON "SquadMember"("squadId", "eventId");

-- CreateIndex
CREATE UNIQUE INDEX "SquadMember_registrationId_eventId_key" ON "SquadMember"("registrationId", "eventId");

-- AddForeignKey
ALTER TABLE "SquadMember" ADD CONSTRAINT "SquadMember_squadId_eventId_fkey" FOREIGN KEY ("squadId", "eventId") REFERENCES "Squad"("id", "eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadMember" ADD CONSTRAINT "SquadMember_registrationId_eventId_fkey" FOREIGN KEY ("registrationId", "eventId") REFERENCES "EventRegistration"("id", "eventId") ON DELETE CASCADE ON UPDATE CASCADE;
