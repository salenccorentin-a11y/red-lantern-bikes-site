// Bikes that should be back and aren't. Pure, no database.
//
// A rental blocks its bike up to its return date only. When the bike is still
// out after that, nobody knows when it comes back, so it counts as taken until
// tomorrow, moving on every day, until staff press "Returned". Trips that
// start later can still be booked: one late bike shouldn't close the summer.

import { addDays } from "@/lib/dates";

/** How many days after today a late bike still counts as taken. */
export const LATE_HOLD_DAYS = 1;

const DAY_MS = 86_400_000;

/** Last day a bike that's late today counts as taken. */
export function lateHoldEnd(today: Date): Date {
  return addDays(today, LATE_HOLD_DAYS);
}

/** Whole days past the return date; 0 when it isn't late. */
export function daysLate(endDate: Date, today: Date): number {
  return Math.max(0, Math.round((today.getTime() - endDate.getTime()) / DAY_MS));
}

export function lateLabel(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"} late`;
}

type Span = { startDate: Date; endDate: Date };

/**
 * The days to show as "late" on the calendar: from the day after the return
 * date to the end of the hold, without covering the bike's other bookings and
 * blocks. Null when nothing is left to show (someone else has it from today).
 */
export function lateSpan(endDate: Date, others: Span[], today: Date): Span | null {
  if (endDate >= today) return null;
  let start = addDays(endDate, 1);
  let end = lateHoldEnd(today);
  const sorted = [...others].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  for (const o of sorted) {
    if (o.endDate < start || o.startDate > end) continue;
    if (o.startDate <= start) start = addDays(o.endDate, 1);
    else end = addDays(o.startDate, -1);
  }
  return start <= end ? { startDate: start, endDate: end } : null;
}
