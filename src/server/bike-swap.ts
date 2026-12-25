// Giving a booking another bike: the first one broke down or came back late,
// or a partner's bike is replaced by one of ours. Dates and price stay.
//
// Before pick-up the blocked days simply move to the new bike. On the road the
// first bike keeps its days up to today, and the new one takes over from today.

import type { PrismaClient } from "@/generated/prisma/client";
import { addDays, formatDisplayDate, parseIsoDate, toIsoDate, todayInSaigon } from "@/lib/dates";
import { lastBlockedDay, rentalBlocks } from "@/lib/occupancy";
import { freeBikes, getSettings, overlapping, transitDaysFor } from "@/server/availability";
import { QUEUED_WRITE, bikeIsFree, lockBike } from "@/server/bike-lock";
import { Refusal, outWithSomeoneElse } from "@/server/booking-admin";
import { isOverlapViolation, withTransientRetry } from "@/server/db-errors";

const CAN_SWAP: readonly string[] = ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_OUT"];

type Swappable = { status: string; startDate: Date; endDate: Date };

/** The first day on the new bike; null when a bike can't be swapped any more. */
export function swapFrom(b: Swappable, today: Date): Date | null {
  if (!CAN_SWAP.includes(b.status)) return null;
  if (b.status !== "CHECKED_OUT" || today <= b.startDate) return b.startDate;
  return today <= b.endDate ? today : null;
}

/** The bikes this booking could have instead, the same model first. */
export async function bikesToSwapTo(db: PrismaClient, bookingId: string, now: Date = new Date()) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { route: true },
  });
  const today = parseIsoDate(todayInSaigon(now))!;
  const from = booking && swapFrom(booking, today);
  if (!booking || !from) return [];
  const { cleaningGapDays } = await getSettings(db);
  const blocks = rentalBlocks({
    start: from,
    end: booking.endDate,
    cleaningGapDays,
    transitDays: transitDaysFor(booking.route),
  });
  const free = await freeBikes(db, { first: from, last: lastBlockedDay(blocks), today });
  const bikes = await db.bike.findMany({
    where: { id: { in: free.map((b) => b.id).filter((id) => id !== booking.bikeId) } },
    orderBy: [{ partner: "asc" }, { model: { sortOrder: "asc" } }, { plate: "asc" }],
    select: { id: true, plate: true, modelId: true, model: { select: { name: true } } },
  });
  const same = (b: { modelId: string }) => (b.modelId === booking.bikeModelId ? 0 : 1);
  return bikes.sort((a, b) => same(a) - same(b)).map((b) => ({ ...b, sameModel: same(b) === 0 }));
}

export type SwapInput = {
  bikeId: string;
  /** Keep the first bike off the road for repairs up to this day ("YYYY-MM-DD"). */
  repairUntil?: string;
  staffId?: string;
};

export async function swapBike(
  db: PrismaClient,
  bookingId: string,
  input: SwapInput,
  now: Date = new Date(),
): Promise<{ ok: true; from: string; to: string } | { ok: false; error: string }> {
  const today = parseIsoDate(todayInSaigon(now))!;
  const repairUntil = input.repairUntil ? parseIsoDate(input.repairUntil) : null;
  if (input.repairUntil && !repairUntil) return { ok: false, error: "Check the repair date." };

  try {
    return await withTransientRetry(() =>
      db.$transaction(async (tx) => {
        const before = await tx.booking.findUnique({
          where: { id: bookingId },
          select: { bikeId: true },
        });
        // Always in the same order, so two swaps at once can't block each other.
        for (const id of [before?.bikeId, input.bikeId].filter((id) => id != null).sort()) {
          await lockBike(tx, id);
        }
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { bike: true, bikeModel: true, route: true },
        });
        if (!booking) throw new Refusal("Booking not found.");
        if (booking.bikeId !== before?.bikeId) {
          throw new Refusal("Someone just changed this booking's bike. Look again.");
        }
        const from = swapFrom(booking, today);
        if (!from) {
          throw new Refusal(
            booking.status === "CHECKED_OUT"
              ? "The return date has passed. Extend the rental first, then swap the bike."
              : "The bike of a returned, cancelled or expired booking can't change.",
          );
        }
        const next = await tx.bike.findUnique({
          where: { id: input.bikeId },
          include: { model: true },
        });
        if (!next || next.status !== "ACTIVE") throw new Refusal("Choose a bike from the list.");
        if (next.id === booking.bikeId) throw new Refusal("The booking already has that bike.");

        const { cleaningGapDays } = await getSettings(tx);
        const blocks = rentalBlocks({
          start: from,
          end: booking.endDate,
          cleaningGapDays,
          transitDays: transitDaysFor(booking.route),
        });
        const onTheRoad = booking.status === "CHECKED_OUT";
        if (onTheRoad) {
          const other = await outWithSomeoneElse(tx, next.id, booking.id);
          if (other) throw new Refusal(`${next.plate} is still out with ${other.customerName}.`);
        }

        // On the road the first bike keeps the days up to today. Its row ends
        // first, so swapping back on the same day finds the bike free again.
        const midway = onTheRoad && from > booking.startDate;
        if (midway) {
          await tx.bikeOccupancy.updateMany({
            where: { bookingId, releasedAt: null, startDate: { gt: today } },
            data: { releasedAt: now },
          });
          await tx.bikeOccupancy.updateMany({
            where: { bookingId, releasedAt: null, endDate: { gt: today } },
            data: { endDate: today },
          });
          // Back to a bike it had earlier today: those rows would overlap.
          await tx.bikeOccupancy.updateMany({
            where: { bookingId, bikeId: next.id, releasedAt: null, endDate: { gte: today } },
            data: { releasedAt: now },
          });
        } else {
          await tx.bikeOccupancy.updateMany({
            where: { bookingId, releasedAt: null },
            data: { releasedAt: now },
          });
        }
        if (!(await bikeIsFree(tx, next.id, from, lastBlockedDay(blocks), today))) {
          throw new Refusal(`${next.plate} is booked or blocked on some of those days.`);
        }
        await tx.bikeOccupancy.createMany({
          data: blocks.map((block) => ({
            bikeId: next.id,
            bookingId,
            kind: block.kind,
            startDate: block.start,
            endDate: block.end,
            createdById: input.staffId,
          })),
        });

        if (repairUntil && booking.bike) {
          // The first bike's last day on the road is today, so repairs start tomorrow.
          const repairFrom = midway ? addDays(today, 1) : today;
          if (repairUntil < repairFrom) {
            throw new Refusal(
              `The repair can't end before ${formatDisplayDate(toIsoDate(repairFrom))}.`,
            );
          }
          const clash = await tx.bikeOccupancy.findFirst({
            where: { bikeId: booking.bike.id, ...overlapping(repairFrom, repairUntil) },
            include: { booking: { select: { reference: true, customerName: true } } },
            orderBy: { startDate: "asc" },
          });
          if (clash) {
            const day = formatDisplayDate(toIsoDate(clash.startDate));
            throw new Refusal(
              clash.booking
                ? `${booking.bike.plate} can't be blocked for repair that long: ${clash.booking.customerName} (${clash.booking.reference}) has it from ${day}. Nothing was changed.`
                : `${booking.bike.plate} is already blocked from ${day}. Nothing was changed.`,
            );
          }
          await tx.bikeOccupancy.create({
            data: {
              bikeId: booking.bike.id,
              kind: "MAINTENANCE",
              startDate: repairFrom,
              endDate: repairUntil,
              note: `Repair, swapped out of ${booking.reference}`,
              createdById: input.staffId,
            },
          });
        }

        const was = `${booking.bikeModel.name} ${booking.bike?.plate ?? ""}`.trim();
        const is = `${next.model.name} ${next.plate}`;
        const line = `${formatDisplayDate(toIsoDate(today))}: bike changed from ${was} to ${is}`;
        await tx.booking.update({
          where: { id: bookingId },
          data: {
            bikeId: next.id,
            bikeModelId: next.modelId,
            staffNote: [booking.staffNote, line].filter(Boolean).join("\n"),
          },
        });
        return { ok: true as const, from: was, to: is };
      }, QUEUED_WRITE),
    );
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, error: error.message };
    if (isOverlapViolation(error)) {
      return { ok: false, error: "Another booking just took that bike. Choose another one." };
    }
    throw error;
  }
}
