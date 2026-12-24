-- One online request can be for several bikes: one booking per bike, same group.
-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "groupId" UUID;

-- CreateIndex
CREATE INDEX "Booking_groupId_idx" ON "Booking"("groupId");
