-- Payments recorded by staff, agreed prices, and the pick-up and return checklist.
-- Only adds things: the version of the site before this one keeps working.

-- AlterEnum
ALTER TYPE "PaymentPurpose" ADD VALUE 'DAMAGE';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "depositReturnedAt" TIMESTAMP(3),
ADD COLUMN     "helmetsBack" INTEGER,
ADD COLUMN     "helmetsOut" INTEGER,
ADD COLUMN     "odometerInKm" INTEGER,
ADD COLUMN     "odometerOutKm" INTEGER,
ADD COLUMN     "priceAgreed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "workshopSentAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "note" TEXT,
ADD COLUMN     "paidOn" DATE;
