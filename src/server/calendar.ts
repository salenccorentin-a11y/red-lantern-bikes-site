// Data for the staff calendar: every active bike with what's booked or
// blocked in a window of days, plus today's pick-ups and returns.

import type { PrismaClient } from "@/generated/prisma/client";
import { addDays } from "@/lib/dates";
import { daysLate, lateHoldEnd, lateSpan } from "@/lib/late";
import { overlapping } from "@/server/availability";

export async function loadCalendar(db: PrismaClient, windowStart: Date, days: number, today: Date) {
  const windowEnd = addDays(windowStart, days - 1);
  const bikes = await db.bike.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ model: { sortOrder: "asc" } }, { plate: "asc" }],
    include: {
      model: { select: { name: true } },
      occupancies: {
        where: overlapping(windowStart, windowEnd),
        orderBy: { startDate: "asc" },
        include: {
          booking: { select: { id: true, reference: true, status: true, customerName: true } },
        },
      },
      // Out past the return date: shown as late until the bike is back.
      bookings: {
        where: { status: "CHECKED_OUT", endDate: { lt: today } },
        orderBy: { endDate: "asc" },
        select: { id: true, customerName: true, endDate: true },
      },
    },
  });
  return bikes.map(({ bookings, ...bike }) => {
    const late = bookings.at(-1) ?? null;
    const span = late && lateSpan(late.endDate, bike.occupancies, today);
    return { ...bike, late: late && span ? { ...late, ...span } : null };
  });
}

export type CalendarBike = Awaited<ReturnType<typeof loadCalendar>>[number];

/** Online booking requests the shop hasn't answered yet, most urgent first. */
export async function waitingRequests(db: PrismaClient) {
  return db.booking.findMany({
    where: { status: "PENDING_PAYMENT", source: "ONLINE" },
    select: {
      id: true,
      customerName: true,
      startDate: true,
      endDate: true,
      holdExpiresAt: true,
      bike: { select: { plate: true } },
      bikeModel: { select: { name: true } },
    },
    orderBy: { holdExpiresAt: "asc" },
  });
}

/**
 * Bikes that should be back and aren't, the latest first, with the next
 * customer waiting for the same bike, if one is due out by tomorrow.
 */
export async function lateReturns(db: PrismaClient, today: Date) {
  const late = await db.booking.findMany({
    where: { status: "CHECKED_OUT", endDate: { lt: today } },
    select: {
      id: true,
      customerName: true,
      customerPhone: true,
      endDate: true,
      dropoffCity: true,
      bikeId: true,
      customer: { select: { id: true, phone: true } },
      bike: { select: { plate: true } },
      bikeModel: { select: { name: true } },
    },
    orderBy: [{ endDate: "asc" }, { createdAt: "asc" }],
  });
  if (late.length === 0) return [];
  const waiting = await db.booking.findMany({
    where: {
      bikeId: { in: late.flatMap((b) => b.bikeId ?? []) },
      status: { in: ["CONFIRMED", "PENDING_PAYMENT"] },
      startDate: { lte: lateHoldEnd(today) },
      endDate: { gte: today },
    },
    select: { id: true, bikeId: true, customerName: true, startDate: true },
    orderBy: { startDate: "asc" },
  });
  return late.map((b) => ({
    ...b,
    daysLate: daysLate(b.endDate, today),
    next: waiting.find((w) => w.bikeId === b.bikeId) ?? null,
  }));
}

/** Bikes going out and coming back today. */
export async function todaysMovements(db: PrismaClient, today: Date) {
  const select = {
    id: true,
    reference: true,
    status: true,
    customerName: true,
    dropoffCity: true,
    bike: { select: { plate: true } },
    bikeModel: { select: { name: true } },
  } as const;
  const [pickups, returns] = await Promise.all([
    db.booking.findMany({
      where: { startDate: today, status: { in: ["CONFIRMED", "PENDING_PAYMENT"] } },
      select,
      orderBy: { createdAt: "asc" },
    }),
    db.booking.findMany({
      where: { endDate: today, status: "CHECKED_OUT" },
      select,
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return { pickups, returns };
}

/**
 * Every pick-up and return from `first` to `last` (inclusive), for the
 * calendar's day list on a phone. Cancelled and declined bookings are left out.
 */
export async function movementsBetween(db: PrismaClient, first: Date, last: Date) {
  const inWindow = { gte: first, lte: last };
  return db.booking.findMany({
    where: {
      status: { in: ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_OUT", "COMPLETED"] },
      OR: [{ startDate: inWindow }, { endDate: inWindow }],
    },
    select: {
      id: true,
      status: true,
      customerName: true,
      startDate: true,
      endDate: true,
      days: true,
      dropoffCity: true,
      bike: { select: { plate: true } },
      bikeModel: { select: { name: true } },
    },
    orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
  });
}
