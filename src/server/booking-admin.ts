// Staff actions on a booking: handing the bike over, taking it back (and
// undoing that), and changing its dates. Giving it another bike is in
// bike-swap.ts.

import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import {
  addDays,
  daysInclusive,
  formatDisplayDate,
  parseIsoDate,
  toIsoDate,
  todayInSaigon,
} from "@/lib/dates";
import { lastBlockedDay, rentalBlocks, type BlockedRange } from "@/lib/occupancy";
import { rentalPrice } from "@/lib/pricing";
import { getSettings, lateRentals, overlapping, transitDaysFor } from "@/server/availability";
import { QUEUED_WRITE, lockBike } from "@/server/bike-lock";
import { isOverlapViolation, withTransientRetry } from "@/server/db-errors";

type Result = { ok: true } | { ok: false; error: string };

/** A reason to refuse, thrown inside a transaction so nothing is written. */
export class Refusal extends Error {}

/** The other rental that has this bike right now, if any. */
export async function outWithSomeoneElse(
  tx: Prisma.TransactionClient,
  bikeId: string,
  bookingId: string,
) {
  return tx.booking.findFirst({
    where: { bikeId, status: "CHECKED_OUT", id: { not: bookingId } },
    select: { reference: true, customerName: true, endDate: true },
  });
}

/**
 * The first day this rental has its current bike: the pick-up day, or later if
 * the bike was swapped on the road (the earlier days belong to the first bike).
 */
async function hasBikeSince(
  tx: Prisma.TransactionClient,
  b: { id: string; bikeId: string | null; status: string; startDate: Date },
): Promise<Date> {
  if (b.status !== "CHECKED_OUT" && b.status !== "COMPLETED") return b.startDate;
  const first = await tx.bikeOccupancy.findFirst({
    where: { bookingId: b.id, bikeId: b.bikeId ?? "", kind: "BOOKING", releasedAt: null },
    orderBy: { startDate: "asc" },
    select: { startDate: true },
  });
  return first && first.startDate > b.startDate ? first.startDate : b.startDate;
}

/** The customer takes the bike. Allowed for confirmed bookings and for requests
 * not answered yet (handing over the bike is the answer). */
export async function checkOut(
  db: PrismaClient,
  bookingId: string,
  now: Date = new Date(),
): Promise<Result> {
  // The bike can't be with two customers: the last one wasn't marked returned.
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: { bikeId: true, bike: { select: { plate: true } } },
  });
  const other = booking?.bikeId && (await outWithSomeoneElse(db, booking.bikeId, bookingId));
  if (other) {
    return {
      ok: false,
      error: `${booking.bike?.plate} is still out with ${other.customerName} (${other.reference}). Mark that rental as returned first, or give this one another bike.`,
    };
  }
  const { count } = await db.booking.updateMany({
    where: { id: bookingId, status: { in: ["CONFIRMED", "PENDING_PAYMENT"] } },
    data: { status: "CHECKED_OUT", checkedOutAt: now, holdExpiresAt: null },
  });
  return count === 1
    ? { ok: true }
    : {
        ok: false,
        error: "This booking can't be checked out (already out, returned or cancelled).",
      };
}

/**
 * The bike is back. If a Saigon round trip ends early, the days it no longer
 * needs are freed (keeping the cleaning gap) so the bike can be rented again.
 * The price doesn't change. One-way bookings keep their train-back block.
 */
export async function checkIn(
  db: PrismaClient,
  bookingId: string,
  now: Date = new Date(),
): Promise<Result> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.booking.updateMany({
      where: { id: bookingId, status: "CHECKED_OUT" },
      data: { status: "COMPLETED", checkedInAt: now },
    });
    if (count !== 1) {
      return { ok: false as const, error: "Only a bike that's out can be checked in." };
    }

    const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    const today = parseIsoDate(todayInSaigon(now))!;
    if (booking.dropoffCity === "SAIGON" && today < booking.endDate) {
      const { cleaningGapDays } = await getSettings(tx);
      const freeFrom = addDays(today, cleaningGapDays);
      await tx.bikeOccupancy.updateMany({
        where: {
          bookingId,
          kind: "BOOKING",
          releasedAt: null,
          endDate: { gt: freeFrom },
          startDate: { lte: freeFrom },
        },
        data: { endDate: freeFrom },
      });
    }
    return { ok: true as const };
  });
}

/**
 * "Returned" was pressed by mistake: the rental is on the road again and gets
 * its days back. All the bikes given, or none. Refused once the rental is in
 * the archive, or when the bike went to someone else meanwhile.
 */
export async function undoCheckIn(db: PrismaClient, bookingIds: string[]): Promise<Result> {
  const ids = [...new Set(bookingIds)].sort();
  try {
    return await withTransientRetry(() =>
      db.$transaction(async (tx) => {
        const bookings = await tx.booking.findMany({
          where: { id: { in: ids }, status: "COMPLETED" },
          include: { bike: true, route: true },
          orderBy: { bikeId: "asc" },
        });
        if (bookings.length === 0) throw new Refusal("This rental isn't marked as returned.");
        const { cleaningGapDays } = await getSettings(tx);
        for (const b of bookings) {
          if (b.archivedAt) throw new Refusal("Take the rental out of the archive first.");
          if (b.bike) {
            await lockBike(tx, b.bike.id);
            const other = await outWithSomeoneElse(tx, b.bike.id, b.id);
            if (other) {
              throw new Refusal(
                `${b.bike.plate} has gone out with ${other.customerName} (${other.reference}) since.`,
              );
            }
            const blocks = rentalBlocks({
              start: await hasBikeSince(tx, b),
              end: b.endDate,
              cleaningGapDays,
              transitDays: transitDaysFor(b.route),
            });
            const clash = await tx.bikeOccupancy.findFirst({
              where: {
                bikeId: b.bike.id,
                ...overlapping(blocks[0].start, lastBlockedDay(blocks)),
                OR: [{ bookingId: null }, { bookingId: { not: b.id } }],
              },
              include: { booking: { select: { reference: true, customerName: true } } },
              orderBy: { startDate: "asc" },
            });
            if (clash) {
              const from = formatDisplayDate(toIsoDate(clash.startDate));
              throw new Refusal(
                clash.booking
                  ? `${b.bike.plate} was booked meanwhile from ${from} by ${clash.booking.customerName} (${clash.booking.reference}). Give that booking another bike first.`
                  : `${b.bike.plate} was blocked meanwhile from ${from}${clash.note ? ` (${clash.note})` : ""}. Lift the block first.`,
              );
            }
            await replaceBlocks(tx, b.id, b.bike.id, blocks);
          }
          await tx.booking.update({
            where: { id: b.id },
            data: { status: "CHECKED_OUT", checkedInAt: null },
          });
        }
        return { ok: true as const };
      }, QUEUED_WRITE),
    );
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, error: error.message };
    if (isOverlapViolation(error)) {
      return { ok: false, error: "Another booking just took those days. Try again." };
    }
    throw error;
  }
}

/** Gives a booking these blocked days on this bike, instead of the ones it has there. */
async function replaceBlocks(
  tx: Prisma.TransactionClient,
  bookingId: string,
  bikeId: string,
  blocks: BlockedRange[],
  now: Date = new Date(),
) {
  await tx.bikeOccupancy.updateMany({
    where: { bookingId, bikeId, releasedAt: null },
    data: { releasedAt: now },
  });
  await tx.bikeOccupancy.createMany({
    data: blocks.map((block) => ({
      bikeId,
      bookingId,
      kind: block.kind,
      startDate: block.start,
      endDate: block.end,
    })),
  });
}

/** Bookings whose dates can still change: not answered, confirmed or out. */
const DATES_CHANGE: readonly string[] = ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_OUT"];

export type DatesChanged = {
  ok: true;
  days: number;
  /** Totals of all the bookings changed, before and after; equal for imported ones (price 0). */
  totalBefore: number;
  totalAfter: number;
  balanceBefore: number;
  balanceAfter: number;
};

/**
 * New dates for a rental, e.g. the customer extends by a couple of days (owner,
 * 2026-11-26: "a lot of time people ask us to extend for a couple of days").
 * Several bookings change together (the bikes of one group), all or none.
 *
 * Each bike's blocked days move with the dates (plus the cleaning gap or the
 * train back), after checking nothing else is booked or blocked on the new
 * days. Once the bike is out, only the return date can change. Priced bookings
 * are priced again for the new length at the model's current rates (the tier
 * can change, e.g. 6 days → 8 days is the weekly rate); per-day extras follow,
 * the one-way fee and the deposit stay. A price agreed by staff moves by the
 * difference between the two lengths at the model's rates. Imported bookings
 * without an agreed price keep price 0: their money is in the rental record.
 */
export async function changeDates(
  db: PrismaClient,
  bookingIds: string[],
  change: { startDate: string; endDate: string },
  now: Date = new Date(),
): Promise<DatesChanged | { ok: false; error: string }> {
  const start = parseIsoDate(change.startDate);
  const end = parseIsoDate(change.endDate);
  if (!start || !end) return { ok: false, error: "Pick both dates." };
  if (end < start) return { ok: false, error: "The return date is before the pick-up date." };
  const ids = [...new Set(bookingIds)];
  const days = daysInclusive(start, end);
  const today = parseIsoDate(todayInSaigon(now))!;

  try {
    return await withTransientRetry(() =>
      db.$transaction(async (tx) => {
        const bookings = await tx.booking.findMany({
          where: { id: { in: ids } },
          include: { addOns: true, bikeModel: true, route: true, bike: true },
        });
        if (bookings.length !== ids.length) throw new Refusal("Booking not found.");
        const { cleaningGapDays } = await getSettings(tx);
        const result: DatesChanged = {
          ok: true,
          days,
          totalBefore: 0,
          totalAfter: 0,
          balanceBefore: 0,
          balanceAfter: 0,
        };

        for (const b of bookings) {
          if (!DATES_CHANGE.includes(b.status)) {
            throw new Refusal(
              "The dates of a returned, cancelled or expired booking can't change.",
            );
          }
          if (b.status === "CHECKED_OUT" && b.startDate.getTime() !== start.getTime()) {
            throw new Refusal("The bike is already out: only the return date can change.");
          }

          if (b.bike) {
            await lockBike(tx, b.bike.id);
            const since = b.status === "CHECKED_OUT" ? await hasBikeSince(tx, b) : start;
            if (end < since) {
              throw new Refusal(
                `The customer has had ${b.bike.plate} since ${formatDisplayDate(toIsoDate(since))}: the return can't be earlier.`,
              );
            }
            const blocks = rentalBlocks({
              start: since,
              end,
              cleaningGapDays,
              transitDays: transitDaysFor(b.route),
            });
            const clash = await tx.bikeOccupancy.findFirst({
              where: {
                bikeId: b.bike.id,
                ...overlapping(since, lastBlockedDay(blocks)),
                // Its own days don't count (bookingId null: a maintenance block).
                OR: [{ bookingId: null }, { bookingId: { notIn: ids } }],
              },
              include: { booking: { select: { reference: true, customerName: true } } },
              orderBy: { startDate: "asc" },
            });
            if (clash) {
              const from = formatDisplayDate(toIsoDate(clash.startDate));
              throw new Refusal(
                clash.booking
                  ? `${b.bike.plate} is booked from ${from} by ${clash.booking.customerName} (${clash.booking.reference}), counting the cleaning day. Give one of them another bike first.`
                  : `${b.bike.plate} is blocked from ${from}${clash.note ? ` (${clash.note})` : ""}.`,
              );
            }
            // Moved to an earlier pick-up: the bike may still be out, and late.
            const late = start < b.startDate && lateRentals(start, lastBlockedDay(blocks), today);
            const lateWith =
              late &&
              (await tx.booking.findFirst({
                where: { bikeId: b.bike.id, id: { notIn: ids }, ...late },
              }));
            if (lateWith) {
              throw new Refusal(
                `${b.bike.plate} is late coming back from ${lateWith.customerName} (${lateWith.reference}).`,
              );
            }
            await replaceBlocks(tx, b.id, b.bike.id, blocks, now);
          }

          let price = {};
          let totalVnd = b.totalVnd;
          let balanceVnd = b.balanceVnd;
          if (b.source !== "IMPORT" || b.priceAgreed) {
            const rental = rentalPrice(b.bikeModel, days);
            if (b.priceAgreed) {
              const before = rentalPrice(b.bikeModel, b.days).rentalVnd;
              rental.rentalVnd = Math.max(0, b.rentalVnd + rental.rentalVnd - before);
            }
            let addOnsVnd = 0;
            for (const a of b.addOns) {
              // Moves by the days added or removed, so an amount staff corrected
              // in the rental record keeps its difference.
              const lineVnd =
                a.pricing === "PER_DAY"
                  ? Math.max(0, a.totalVnd + a.unitPrice * (days - b.days) * a.quantity)
                  : a.totalVnd;
              addOnsVnd += lineVnd;
              if (lineVnd !== a.totalVnd) {
                await tx.bookingAddOn.update({ where: { id: a.id }, data: { totalVnd: lineVnd } });
              }
            }
            totalVnd = rental.rentalVnd + b.oneWayFeeVnd + addOnsVnd;
            const depositVnd = Math.min(b.depositVnd, totalVnd);
            balanceVnd = totalVnd - depositVnd;
            price = {
              rateTier: rental.rateTier,
              dailyRate: rental.dailyRate,
              rentalVnd: rental.rentalVnd,
              addOnsVnd,
              totalVnd,
              depositVnd,
              balanceVnd,
            };
          }
          await tx.booking.update({
            where: { id: b.id },
            data: { startDate: start, endDate: end, days, ...price },
          });
          result.totalBefore += b.totalVnd;
          result.totalAfter += totalVnd;
          result.balanceBefore += b.balanceVnd;
          result.balanceAfter += balanceVnd;
        }
        return result;
      }, QUEUED_WRITE),
    );
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, error: error.message };
    // Backstop: another booking took those days a moment ago.
    if (isOverlapViolation(error)) {
      return { ok: false, error: "Another booking just took those days. Try again." };
    }
    throw error;
  }
}

export async function saveStaffNote(db: PrismaClient, bookingId: string, note: string) {
  await db.booking.update({ where: { id: bookingId }, data: { staffNote: note.trim() || null } });
}
