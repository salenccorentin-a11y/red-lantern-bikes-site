// Booking requests: until online payments exist, every online booking waits
// for the shop's answer. The request holds its bike (so nobody else can take
// it meanwhile); the shop gets an email with Accept and Decline links, and
// arranges payment with the customer itself after accepting.
//
// This file has the two answers and the emails around them. Creating the
// request, and letting an unanswered one lapse, is in bookings.ts.

import type { BookingStatus, Prisma, PrismaClient } from "@/generated/prisma/client";
import { whatsappLink } from "@/content/business";
import { dropoffLabel } from "@/lib/cities";
import {
  formatDisplayDate,
  formatSaigonDateTime,
  parseIsoDate,
  toIsoDate,
  todayInSaigon,
} from "@/lib/dates";
import { QUEUED_WRITE, bikeIsFree, lockBike } from "@/server/bike-lock";
import { isOverlapViolation, withTransientRetry } from "@/server/db-errors";
import { sendEmail, type Email } from "@/server/email";
import {
  bookingAcceptedEmail,
  bookingDeclinedEmail,
  bookingReceivedEmail,
  bookingRequestEmail,
  requestExpiredEmail,
  type RequestEmailData,
} from "@/server/emails/booking-request";
import { reportError } from "@/server/report-error";

export type AnswerError =
  | "NOT_FOUND"
  /** Already accepted (or the rental has even started). */
  | "ALREADY_ACCEPTED"
  /** Already declined or cancelled. */
  | "ALREADY_DECLINED"
  /** The request lapsed and someone else has the bike for those days now. */
  | "BIKE_TAKEN"
  /** The request lapsed and its pick-up day has passed. */
  | "TOO_LATE";

export type AnswerResult = { ok: true } | { ok: false; error: AnswerError };

const fail = (error: AnswerError): AnswerResult => ({ ok: false, error });

/** Requests the shop can still answer. */
const OPEN = ["PENDING_PAYMENT", "EXPIRED"] as const;
const isOpen = (b: { status: BookingStatus }) => OPEN.some((status) => status === b.status);

/** Undoes the whole answer when one of the bikes can't be accepted. */
class Refused extends Error {
  constructor(readonly answer: AnswerError) {
    super(answer);
  }
}

type RequestBooking = Prisma.BookingGetPayload<{ include: { occupancies: true } }>;

/** The bookings of one request: one per bike. A single bike has no group. */
async function requestBookings(tx: Prisma.TransactionClient, bookingId: string) {
  const booking = await tx.booking.findUnique({
    where: { id: bookingId },
    include: { occupancies: true },
  });
  if (!booking) return null;
  const all: RequestBooking[] = booking.groupId
    ? await tx.booking.findMany({
        where: { groupId: booking.groupId },
        include: { occupancies: true },
        // Always in the same order, so two answers at once can't block each other.
        orderBy: { bikeId: "asc" },
      })
    : [booking];
  return { booking, open: all.filter(isOpen) };
}

/** Why a request with nothing left to answer can't be answered. */
const alreadyAnswered = (b: { status: BookingStatus }): AnswerError =>
  b.status === "CANCELLED" ? "ALREADY_DECLINED" : "ALREADY_ACCEPTED";

/**
 * The shop accepts a request: the booking is confirmed and keeps its bike.
 * A request for several bikes is accepted whole, or not at all. A request that
 * lapsed unanswered can still be accepted, as long as its bikes are still free
 * for those days.
 */
export async function acceptRequest(
  db: PrismaClient,
  bookingId: string,
  now: Date = new Date(),
): Promise<AnswerResult> {
  try {
    return await withTransientRetry(() =>
      db.$transaction(async (tx) => {
        const request = await requestBookings(tx, bookingId);
        if (!request) return fail("NOT_FOUND");
        if (request.open.length === 0) return fail(alreadyAnswered(request.booking));
        for (const booking of request.open) await acceptOne(tx, booking, now);
        return { ok: true as const };
      }, QUEUED_WRITE),
    );
  } catch (error) {
    if (error instanceof Refused) return fail(error.answer);
    // Backstop: the database itself refused to give the days back.
    if (isOverlapViolation(error)) return fail("BIKE_TAKEN");
    throw error;
  }
}

async function acceptOne(tx: Prisma.TransactionClient, booking: RequestBooking, now: Date) {
  const { id, bikeId } = booking;
  if (booking.status === "PENDING_PAYMENT") {
    // Only if it's still waiting: two clicks at once must not both count.
    const { count } = await tx.booking.updateMany({
      where: { id, status: "PENDING_PAYMENT" },
      data: { status: "CONFIRMED", holdExpiresAt: null },
    });
    if (count === 0) throw new Refused("ALREADY_ACCEPTED");
    return;
  }

  // It lapsed, and its days were freed. Take them back, if nobody else has
  // booked or blocked the bike since.
  if (toIsoDate(booking.startDate) < todayInSaigon(now)) throw new Refused("TOO_LATE");
  // Only the days it had when it lapsed (released together): older rows are
  // from other dates or another bike, changed while the request was waiting.
  const mine = booking.occupancies.filter((o) => o.bikeId === bikeId && o.releasedAt);
  const lapsedAt = Math.max(...mine.map((o) => o.releasedAt!.getTime()));
  const occupancies = mine.filter((o) => o.releasedAt!.getTime() === lapsedAt);
  if (!bikeId || occupancies.length === 0) throw new Refused("BIKE_TAKEN");
  const times = occupancies.flatMap((o) => [o.startDate, o.endDate]);
  const first = new Date(Math.min(...times.map((d) => d.getTime())));
  const last = new Date(Math.max(...times.map((d) => d.getTime())));
  await lockBike(tx, bikeId);
  const today = parseIsoDate(todayInSaigon(now))!;
  if (!(await bikeIsFree(tx, bikeId, first, last, today))) throw new Refused("BIKE_TAKEN");
  await tx.bikeOccupancy.updateMany({
    where: { id: { in: occupancies.map((o) => o.id) } },
    data: { releasedAt: null },
  });
  await tx.booking.update({ where: { id }, data: { status: "CONFIRMED", holdExpiresAt: null } });
}

/** The shop declines a request: every bike in it is cancelled and free again. */
export async function declineRequest(
  db: PrismaClient,
  bookingId: string,
  now: Date = new Date(),
): Promise<AnswerResult> {
  return db.$transaction(async (tx) => {
    const request = await requestBookings(tx, bookingId);
    if (!request) return fail("NOT_FOUND");
    const ids = request.open.map((b) => b.id);
    const { count } = await tx.booking.updateMany({
      where: { id: { in: ids }, status: { in: [...OPEN] } },
      data: { status: "CANCELLED", cancelledAt: now, holdExpiresAt: null },
    });
    if (count === 0) {
      // An accepted booking is cancelled from the staff area, not from the email link.
      const answered = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
      return fail(alreadyAnswered(answered));
    }
    await tx.bikeOccupancy.updateMany({
      where: { bookingId: { in: ids }, releasedAt: null, booking: { status: "CANCELLED" } },
      data: { releasedAt: now },
    });
    return { ok: true as const };
  });
}

/** In plain words, for the page the shop sees after clicking. */
export const ANSWER_ERROR_TEXT: Record<AnswerError, string> = {
  NOT_FOUND: "This booking request doesn't exist any more.",
  ALREADY_ACCEPTED: "This booking was already accepted. To cancel it, open it in the staff area.",
  ALREADY_DECLINED: "This request was already declined or cancelled.",
  BIKE_TAKEN:
    "This request ran out before it was answered, and the bike has been booked or blocked for those days since. Ask the customer to send a new request, or create the booking as a walk-in on another bike.",
  TOO_LATE: "This request ran out before it was answered, and its pick-up day has passed.",
};

// ─── Emails ─────────────────────────────────────────────────────────────────

/** Where booking requests are sent: the shop's own inbox. */
export function shopEmail(): string | null {
  return process.env.BOOKINGS_EMAIL || process.env.ENQUIRIES_EMAIL || null;
}

const siteUrl = () => process.env.SITE_URL ?? "http://localhost:3000";

/**
 * The bookings of a request that belong together now, first bike first: all
 * the bikes still in the same state as this one. A bike the shop cancelled on
 * its own is left out.
 */
export async function bookingsTogether(db: PrismaClient, bookingId: string) {
  const include = { bikeModel: true, bike: true, addOns: true } as const;
  const booking = await db.booking.findUniqueOrThrow({ where: { id: bookingId }, include });
  if (!booking.groupId) return [booking];
  return db.booking.findMany({
    where: { groupId: booking.groupId, status: booking.status },
    include,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

/** Everything the emails say about one request, whatever its number of bikes. */
export async function requestEmailData(
  db: PrismaClient,
  bookingId: string,
): Promise<RequestEmailData> {
  const all = await bookingsTogether(db, bookingId);
  const b = all[0];
  const sum = (of: (booking: (typeof all)[number]) => number) =>
    all.reduce((total, booking) => total + of(booking), 0);
  return {
    reference: b.reference,
    bikes: all.map((one) => ({
      reference: one.reference,
      name: one.bikeModel.name,
      plate: one.bike?.plate ?? null,
      rentalVnd: one.rentalVnd,
      oneWayFeeVnd: one.oneWayFeeVnd,
      addOns: one.addOns.map((a) => ({
        name: a.name,
        quantity: a.quantity,
        totalVnd: a.totalVnd,
      })),
    })),
    startDate: formatDisplayDate(toIsoDate(b.startDate)),
    endDate: formatDisplayDate(toIsoDate(b.endDate)),
    days: b.days,
    dropoffLabel: dropoffLabel(b.dropoffCity),
    totalVnd: sum((one) => one.totalVnd),
    depositVnd: sum((one) => one.depositVnd),
    balanceVnd: sum((one) => one.balanceVnd),
    customerName: b.customerName,
    customerEmail: b.customerEmail,
    customerPhone: b.customerPhone,
    customerNote: b.customerNote,
    answerBy:
      b.status === "PENDING_PAYMENT" && b.holdExpiresAt
        ? formatSaigonDateTime(b.holdExpiresAt)
        : null,
    bookingUrl: `${siteUrl()}/booking/${b.viewToken}`,
    decisionUrl: `${siteUrl()}/staff/request/${b.decisionToken}`,
    staffUrl: `${siteUrl()}/staff/bookings/${b.id}`,
    bookUrl: `${siteUrl()}/book`,
    whatsappUrl: whatsappLink(`Hi Red Lantern Bikes! About my booking ${b.reference}.`),
  };
}

type Send = (email: Email) => Promise<unknown>;

/**
 * A new request: tells the shop (with the Accept / Decline links) and the
 * customer. The request stands even if an email fails; it's in the staff area.
 */
export async function sendRequestEmails(
  db: PrismaClient,
  bookingId: string,
  send: Send = sendEmail,
) {
  const d = await requestEmailData(db, bookingId);
  const shop = shopEmail();
  if (shop) {
    try {
      await send(bookingRequestEmail(shop, d));
    } catch (error) {
      await reportError(`Booking request ${d.reference}: email to the shop failed`, error);
    }
  } else {
    await reportError(
      `Booking request ${d.reference}: nobody was told`,
      new Error("BOOKINGS_EMAIL is not set, so booking requests can't be emailed to the shop."),
    );
  }
  if (d.customerEmail) {
    try {
      await send(bookingReceivedEmail(d.customerEmail, d));
    } catch (error) {
      await reportError(`Booking request ${d.reference}: email to the customer failed`, error);
    }
  }
}

/** Tells the customer the shop's answer. Returns false if the email couldn't be sent. */
export async function sendAnswerEmail(
  db: PrismaClient,
  bookingId: string,
  answer: { accepted: true } | { accepted: false; reason: string | null },
  send: Send = sendEmail,
): Promise<boolean> {
  const d = await requestEmailData(db, bookingId);
  if (!d.customerEmail) return false;
  try {
    await send(
      answer.accepted
        ? bookingAcceptedEmail(d.customerEmail, d)
        : bookingDeclinedEmail(d.customerEmail, d, answer.reason),
    );
    return true;
  } catch (error) {
    await reportError(`Booking ${d.reference}: the answer email to the customer failed`, error);
    return false;
  }
}

export { bookingRequestEmail, requestExpiredEmail };
