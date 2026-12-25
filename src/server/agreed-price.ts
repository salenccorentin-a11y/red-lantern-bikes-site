// A price agreed with the customer for the whole rental, typed in the walk-in
// form. Afterwards the amounts are corrected bike by bike in the rental record
// (src/server/rental-record.ts).

import type { PrismaClient } from "@/generated/prisma/client";
import { formatVnd } from "@/lib/money";
import { rentalPrice } from "@/lib/pricing";
import { splitVnd } from "@/lib/rental-money";

type Result = { ok: true } | { ok: false; error: string };

/**
 * A price agreed for the whole rental, extras and one-way fee included. With
 * several bikes it's shared between them in proportion to their usual price.
 * `amount` null goes back to the usual price (0 for a rental imported from
 * Notion, which has none).
 *
 * The rental line carries the difference, so every price list (customer page,
 * emails, staff pages) still adds up to its total.
 */
export async function setAgreedPrice(
  db: PrismaClient,
  bookingIds: string[],
  amount: number | null,
): Promise<Result> {
  const bookings = await db.booking.findMany({
    where: { id: { in: bookingIds }, status: { notIn: ["CANCELLED", "EXPIRED"] } },
    include: { bikeModel: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  if (bookings.length === 0) return { ok: false, error: "This booking has no price to change." };

  const extras = bookings.map((b) => b.oneWayFeeVnd + b.addOnsVnd);
  const extrasTotal = extras.reduce((a, b) => a + b, 0);
  const usual = bookings.map((b) => rentalPrice(b.bikeModel, b.days).rentalVnd);
  if (amount !== null && amount < extrasTotal) {
    return {
      ok: false,
      error: `The agreed price includes the extras and one-way fee, which are already ${formatVnd(extrasTotal)}.`,
    };
  }
  const rentals =
    amount === null
      ? bookings.map((b, i) => (b.source === "IMPORT" ? 0 : usual[i]))
      : splitVnd(amount - extrasTotal, usual);

  await db.$transaction(
    bookings.map((b, i) => {
      const totalVnd = rentals[i] + extras[i];
      const depositVnd = Math.min(b.depositVnd, totalVnd);
      return db.booking.update({
        where: { id: b.id },
        data: {
          priceAgreed: amount !== null,
          rentalVnd: rentals[i],
          totalVnd,
          depositVnd,
          balanceVnd: totalVnd - depositVnd,
        },
      });
    }),
  );
  return { ok: true };
}
