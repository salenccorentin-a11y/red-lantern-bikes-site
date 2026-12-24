import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  acceptRequest,
  declineRequest,
  sendAnswerEmail,
  sendRequestEmails,
} from "@/server/booking-requests";
import { formatVnd } from "@/lib/money";
import { cancelBooking, releaseExpiredHolds, reserveBike, reserveBikes } from "@/server/bookings";
import type { Email } from "@/server/email";
import { createTestClient, resetDatabase } from "@/test/db";
import { NOW, onlineBooking, seededFleet } from "@/test/fixtures";

const db = createTestClient();
let fleet: Awaited<ReturnType<typeof seededFleet>>;

beforeEach(async () => {
  await resetDatabase(db);
  fleet = await seededFleet(db);
  process.env.BOOKINGS_EMAIL = "shop@example.com";
});
afterAll(() => db.$disconnect());

const HOUR_MS = 3_600_000;
const later = (hours: number) => new Date(NOW.getTime() + hours * HOUR_MS);

/** Collects emails instead of sending them. */
function outbox() {
  const sent: Email[] = [];
  return { sent, send: async (email: Email) => void sent.push(email) };
}

/** A request for the only Versys, so "is the bike still free?" is easy to test. */
async function request(overrides: Parameters<typeof onlineBooking>[1] = {}) {
  const result = await reserveBike(db, onlineBooking(fleet.versys.id, overrides));
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.booking;
}

const statusOf = async (id: string) =>
  (await db.booking.findUniqueOrThrow({ where: { id } })).status;
const activeBlocks = (bookingId: string) =>
  db.bikeOccupancy.count({ where: { bookingId, releasedAt: null } });

describe("accepting a booking request", () => {
  it("confirms the booking, keeps the bike and stops the clock", async () => {
    const booking = await request();
    expect(await acceptRequest(db, booking.id, later(1))).toEqual({ ok: true });

    const after = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(after.status).toBe("CONFIRMED");
    expect(after.holdExpiresAt).toBeNull();
    expect(await activeBlocks(booking.id)).toBe(1);

    // Long after the answer deadline, it's still confirmed.
    expect(await releaseExpiredHolds(db, later(48))).toBe(0);
    expect(await statusOf(booking.id)).toBe("CONFIRMED");
  });

  it("counts only once when clicked twice", async () => {
    const booking = await request();
    expect(await acceptRequest(db, booking.id)).toEqual({ ok: true });
    expect(await acceptRequest(db, booking.id)).toEqual({ ok: false, error: "ALREADY_ACCEPTED" });
  });

  it("still works after the request ran out, if the bike is free", async () => {
    const booking = await request();
    await releaseExpiredHolds(db, later(25));
    expect(await statusOf(booking.id)).toBe("EXPIRED");
    expect(await activeBlocks(booking.id)).toBe(0);

    expect(await acceptRequest(db, booking.id, later(26))).toEqual({ ok: true });
    expect(await statusOf(booking.id)).toBe("CONFIRMED");
    expect(await activeBlocks(booking.id)).toBe(1);
  });

  it("refuses a request that ran out once someone else has the bike", async () => {
    const first = await request();
    await releaseExpiredHolds(db, later(25));
    const second = await request({
      now: later(25),
      startDate: "2026-11-15",
      endDate: "2026-11-20",
    });

    expect(await acceptRequest(db, first.id, later(26))).toEqual({
      ok: false,
      error: "BIKE_TAKEN",
    });
    expect(await statusOf(first.id)).toBe("EXPIRED");
    expect(await activeBlocks(second.id)).toBe(1);
  });

  it("refuses a request that ran out once its pick-up day has passed", async () => {
    const booking = await request({ startDate: "2026-10-12", endDate: "2026-10-14" });
    await releaseExpiredHolds(db, later(25));
    expect(await acceptRequest(db, booking.id, later(72))).toEqual({
      ok: false,
      error: "TOO_LATE",
    });
  });

  it("refuses a declined request", async () => {
    const booking = await request();
    await declineRequest(db, booking.id);
    expect(await acceptRequest(db, booking.id)).toEqual({ ok: false, error: "ALREADY_DECLINED" });
  });
});

describe("declining a booking request", () => {
  it("cancels it and frees the bike for the next customer", async () => {
    const booking = await request();
    expect(await declineRequest(db, booking.id, later(1))).toEqual({ ok: true });

    const after = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(after.status).toBe("CANCELLED");
    expect(after.cancelledAt).toEqual(later(1));
    expect(await activeBlocks(booking.id)).toBe(0);

    // The only Versys can be requested again for the same days.
    await request({ now: later(2) });
  });

  it("doesn't cancel a booking that was already accepted", async () => {
    const booking = await request();
    await acceptRequest(db, booking.id);
    expect(await declineRequest(db, booking.id)).toEqual({ ok: false, error: "ALREADY_ACCEPTED" });
    expect(await statusOf(booking.id)).toBe("CONFIRMED");
    expect(await activeBlocks(booking.id)).toBe(1);
  });
});

describe("booking request emails", () => {
  it("sends the shop every detail with accept and decline links, and tells the customer", async () => {
    const helmet = await db.addOn.findUniqueOrThrow({ where: { slug: "premium-helmet" } });
    const booking = await request({
      addOns: [{ addOnId: helmet.id, quantity: 2 }],
      customer: {
        name: "Test Rider",
        email: "rider@example.com",
        phone: "+44 7700 900123",
        note: "Arriving on the night bus",
      },
    });
    const box = outbox();
    await sendRequestEmails(db, booking.id, box.send);

    const [toShop, toCustomer] = box.sent;
    expect(toShop.to).toBe("shop@example.com");
    expect(toShop.replyTo).toBe("rider@example.com");
    expect(toShop.subject).toContain(booking.reference);
    for (const part of [
      "Test Rider",
      "rider@example.com",
      "+44 7700 900123",
      "Arriving on the night bus",
      "Kawasaki Versys X300",
      booking.bike!.plate,
      "Tue 10 Nov 2026 to Tue 17 Nov 2026 (8 days)",
      "Premium helmet × 2",
      `/staff/request/${booking.decisionToken}?answer=accept`,
      `/staff/request/${booking.decisionToken}?answer=decline`,
    ]) {
      expect(toShop.text).toContain(part);
    }

    expect(toCustomer.to).toBe("rider@example.com");
    expect(toCustomer.text).toContain("nothing to pay yet");
    expect(toCustomer.text).toContain(`/booking/${booking.viewToken}`);
    // The customer never sees the shop's accept link or the plate.
    expect(toCustomer.text).not.toContain(booking.decisionToken);
    expect(toCustomer.html).not.toContain(booking.decisionToken);
  });

  it("tells the customer the answer, with the shop's reason when declined", async () => {
    const booking = await request();
    const box = outbox();

    await acceptRequest(db, booking.id);
    expect(await sendAnswerEmail(db, booking.id, { accepted: true }, box.send)).toBe(true);
    expect(box.sent[0].subject).toBe(`Booking ${booking.reference} is confirmed`);
    expect(box.sent[0].text).toContain("arrange the booking deposit");

    const other = await request({ startDate: "2026-12-01", endDate: "2026-12-05" });
    await declineRequest(db, other.id);
    await sendAnswerEmail(
      db,
      other.id,
      { accepted: false, reason: "That bike is <in the workshop> that week." },
      box.send,
    );
    expect(box.sent[1].text).toContain("That bike is <in the workshop> that week.");
    expect(box.sent[1].html).toContain("&lt;in the workshop&gt;");
    expect(box.sent[1].html).not.toContain("<in the workshop>");
  });

  it("reports false when the answer email can't be sent", async () => {
    const booking = await request();
    await acceptRequest(db, booking.id);
    const failing = async () => {
      throw new Error("Resend is down");
    };
    expect(await sendAnswerEmail(db, booking.id, { accepted: true }, failing)).toBe(false);
  });
});

describe("one request for several bikes", () => {
  /** Two XR150 and the only Versys, one with extras. Returns the bookings in order. */
  async function groupRequest(now = NOW) {
    const helmet = await db.addOn.findUniqueOrThrow({ where: { slug: "premium-helmet" } });
    const trip = onlineBooking(fleet.xr150.id, { now });
    const result = await reserveBikes(db, trip, [
      { modelId: fleet.xr150.id, addOns: [{ addOnId: helmet.id, quantity: 1 }] },
      { modelId: fleet.xr150.id, addOns: [] },
      { modelId: fleet.versys.id, addOns: [] },
    ]);
    if (!result.ok) throw new Error(JSON.stringify(result));
    return Promise.all(
      result.bookingIds.map((id) =>
        db.booking.findUniqueOrThrow({ where: { id }, include: { bike: true } }),
      ),
    );
  }
  const statuses = async (bookings: { id: string }[]) =>
    Promise.all(bookings.map((b) => statusOf(b.id)));

  it("makes one booking per bike, each with its own deposit, in one group", async () => {
    const bookings = await groupRequest();
    expect(new Set(bookings.map((b) => b.bikeId)).size).toBe(3);
    expect(bookings[0].groupId).not.toBeNull();
    expect(new Set(bookings.map((b) => b.groupId)).size).toBe(1);
    expect(new Set(bookings.map((b) => b.customerId)).size).toBe(1);
    expect(bookings.map((b) => b.depositVnd)).toEqual([1_500_000, 1_500_000, 1_500_000]);
    expect(new Set(bookings.map((b) => b.holdExpiresAt!.getTime())).size).toBe(1);
  });

  it("leaves a request for one bike without a group", async () => {
    const { modelId, addOns, ...trip } = onlineBooking(fleet.xr150.id);
    const result = await reserveBikes(db, trip, [{ modelId, addOns }]);
    if (!result.ok) throw new Error("not booked");
    const booking = await db.booking.findUniqueOrThrow({ where: { id: result.bookingIds[0] } });
    expect(booking.groupId).toBeNull();
  });

  it("accepts every bike with one answer, whichever bike it's given on", async () => {
    const bookings = await groupRequest();
    expect(await acceptRequest(db, bookings[1].id)).toEqual({ ok: true });
    expect(await statuses(bookings)).toEqual(["CONFIRMED", "CONFIRMED", "CONFIRMED"]);
    expect(await acceptRequest(db, bookings[0].id)).toEqual({
      ok: false,
      error: "ALREADY_ACCEPTED",
    });
  });

  it("counts two answers at the same moment once", async () => {
    const bookings = await groupRequest();
    const answers = await Promise.all([
      acceptRequest(db, bookings[0].id),
      acceptRequest(db, bookings[2].id),
    ]);
    expect(answers.filter((a) => a.ok)).toHaveLength(1);
    expect(await statuses(bookings)).toEqual(["CONFIRMED", "CONFIRMED", "CONFIRMED"]);
  });

  it("declines every bike with one answer and frees them", async () => {
    const bookings = await groupRequest();
    expect(await declineRequest(db, bookings[0].id)).toEqual({ ok: true });
    expect(await statuses(bookings)).toEqual(["CANCELLED", "CANCELLED", "CANCELLED"]);
    for (const b of bookings) expect(await activeBlocks(b.id)).toBe(0);
  });

  it("accepts none of a request that ran out if one of its bikes is gone", async () => {
    const bookings = await groupRequest();
    await releaseExpiredHolds(db, later(25));
    await request({ now: later(25) }); // someone else takes the only Versys

    expect(await acceptRequest(db, bookings[0].id, later(26))).toEqual({
      ok: false,
      error: "BIKE_TAKEN",
    });
    expect(await statuses(bookings)).toEqual(["EXPIRED", "EXPIRED", "EXPIRED"]);
    for (const b of bookings) expect(await activeBlocks(b.id)).toBe(0);
  });

  it("leaves out a bike the shop cancelled on its own", async () => {
    const bookings = await groupRequest();
    await cancelBooking(db, bookings[2].id);
    // The email's link is the first bike's; an answer on any bike works.
    expect(await acceptRequest(db, bookings[2].id)).toEqual({ ok: true });
    expect(await statuses(bookings)).toEqual(["CONFIRMED", "CONFIRMED", "CANCELLED"]);

    const box = outbox();
    await sendAnswerEmail(db, bookings[0].id, { accepted: true }, box.send);
    expect(box.sent[0].text).toContain("your 2 bikes are reserved");
    expect(box.sent[0].text).toContain("booking deposit of 3.000.000₫");
  });

  it("sends the shop and the customer one email each, with every bike", async () => {
    const bookings = await groupRequest();
    const box = outbox();
    await sendRequestEmails(db, bookings[0].id, box.send);
    expect(box.sent).toHaveLength(2);

    const [toShop, toCustomer] = box.sent;
    expect(toShop.subject).toContain("2 × Honda XR150, Kawasaki Versys X300");
    for (const b of bookings) {
      expect(toShop.text).toContain(b.reference);
      expect(toShop.text).toContain(b.bike!.plate);
      expect(toCustomer.text).toContain(b.reference);
      expect(toCustomer.text).not.toContain(b.bike!.plate);
    }
    const total = bookings.reduce((sum, b) => sum + b.totalVnd, 0);
    for (const email of [toShop, toCustomer]) {
      expect(email.text).toContain(`Total: ${formatVnd(total)}`);
      expect(email.text).toContain("Booking deposit for 3 bikes (non-refundable): 4.500.000₫");
    }
    expect(toShop.text).toContain("Your answer is for all 3 bikes.");
    expect(toShop.text).toContain("Bike 1, premium helmet");
    expect(toCustomer.text).toContain("Your 3 bikes are held");
  });

  it("books nothing when one of the bikes isn't free", async () => {
    await request();
    const before = await db.booking.count();
    const trip = onlineBooking(fleet.xr150.id);
    const result = await reserveBikes(db, trip, [
      { modelId: fleet.xr150.id, addOns: [] },
      { modelId: fleet.versys.id, addOns: [] },
    ]);
    expect(result).toEqual({ ok: false, error: { code: "NO_BIKE_AVAILABLE" }, index: 1 });
    expect(await db.booking.count()).toBe(before);
  });
});
