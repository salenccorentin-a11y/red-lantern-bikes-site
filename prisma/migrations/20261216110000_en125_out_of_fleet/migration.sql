-- The EN125 leaves the fleet (owner, 2026-12-16). Off sale: no new bookings
-- online or at the counter. Nothing is deleted, so past rentals keep their bike.
UPDATE "BikeModel"
SET "active" = false, "updatedAt" = now()
WHERE "slug" = 'suzuki-en125';

-- Retire its bikes (the shop's own and the partner stand-in), except one that
-- still has a current or coming booking: the same rule as the staff settings.
UPDATE "Bike" b
SET "status" = 'RETIRED', "updatedAt" = now()
FROM "BikeModel" m
WHERE m."id" = b."modelId"
  AND m."slug" = 'suzuki-en125'
  AND b."status" = 'ACTIVE'
  AND NOT EXISTS (
    SELECT 1
    FROM "Booking" k
    WHERE k."bikeId" = b."id"
      AND k."status" IN ('PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_OUT')
      AND k."endDate" >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
  );
