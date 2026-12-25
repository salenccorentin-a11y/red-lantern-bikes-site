// Money staff record by hand: payments received (or given back), and a price
// agreed with the customer. All in VND, also for the odd euro transfer (owner,
// 25 November 2026). The security deposit isn't a payment: it goes back to the
// customer (src/server/handover.ts).

import type { PaymentMethod, PaymentPurpose, PrismaClient } from "@/generated/prisma/client";
import { parseIsoDate, todayInSaigon } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { rentalPrice } from "@/lib/pricing";
import { VND_HINT, parseVnd, splitVnd } from "@/lib/rental-money";

export const METHODS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
  MOMO: "Momo",
  ZALOPAY: "ZaloPay",
  VNPAY: "VNPay",
};

export const PURPOSES: Record<PaymentPurpose, string> = {
  DEPOSIT: "Booking deposit",
  BALANCE: "Rental price (balance)",
  EXTRA: "Extra (late fee, luggage…)",
  DAMAGE: "Damage paid by the customer",
  REFUND: "Refund to the customer",
};

type Result = { ok: true } | { ok: false; error: string };

export type PaymentInput = {
  amount: string;
  method: string;
  purpose: string;
  /** "YYYY-MM-DD"; empty means today. */
  paidOn: string;
  note: string;
};

export async function recordPayment(
  db: PrismaClient,
  bookingId: string,
  input: PaymentInput,
  staffId?: string,
  now: Date = new Date(),
): Promise<Result & { amountVnd?: number }> {
  const amount = parseVnd(input.amount);
  if (amount === null) return { ok: false, error: VND_HINT };
  if (!Object.hasOwn(METHODS, input.method)) return { ok: false, error: "Choose how it was paid." };
  if (!Object.hasOwn(PURPOSES, input.purpose)) {
    return { ok: false, error: "Choose what it was for." };
  }
  const today = parseIsoDate(todayInSaigon(now))!;
  const paidOn = input.paidOn.trim() ? parseIsoDate(input.paidOn.trim()) : today;
  if (!paidOn) return { ok: false, error: "Check the payment date." };
  if (paidOn > today) return { ok: false, error: "The payment date can't be in the future." };
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: { status: true },
  });
  if (!booking) return { ok: false, error: "Booking not found." };

  const amountVnd = input.purpose === "REFUND" ? -amount : amount;
  await db.payment.create({
    data: {
      bookingId,
      amountVnd,
      method: input.method as PaymentMethod,
      purpose: input.purpose as PaymentPurpose,
      status: "PAID",
      paidOn,
      note: input.note.trim().slice(0, 300) || null,
      confirmedAt: now,
      confirmedById: staffId,
    },
  });
  return { ok: true, amountVnd };
}

/** Entered by mistake: the payment stays in the list, crossed out, and stops counting. */
export async function cancelPayment(db: PrismaClient, paymentId: string): Promise<Result> {
  const { count } = await db.payment.updateMany({
    where: { id: paymentId, status: "PAID" },
    data: { status: "CANCELLED" },
  });
  return count === 1 ? { ok: true } : { ok: false, error: "That payment is already crossed out." };
}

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
