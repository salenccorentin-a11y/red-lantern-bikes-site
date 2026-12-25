// Payments and agreed prices typed by staff, and the pick-up/return checklist.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { rentalMoney } from "@/lib/rental-money";
import { changeDates } from "@/server/booking-admin";
import { reserveBike, reserveBikes } from "@/server/bookings";
import { bookingFromEnquiry, createEnquiry, openEnquiries } from "@/server/enquiries";
import { savePickup, saveReturn } from "@/server/handover";
import { cancelPayment, recordPayment, setAgreedPrice } from "@/server/payments";
import { createTestClient, resetDatabase } from "@/test/db";
import { NOW, onlineBooking, seededFleet } from "@/test/fixtures";

const db = createTestClient();
let fleet: Awaited<ReturnType<typeof seededFleet>>;

beforeEach(async () => {
  await resetDatabase(db);
  fleet = await seededFleet(db);
});
afterAll(() => db.$disconnect());

async function book(overrides = {}) {
  const result = await reserveBike(
    db,
    onlineBooking(fleet.xr150.id, { source: "WALK_IN", ...overrides }),
  );
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.booking;
}
const load = (id: string) =>
  db.booking.findUniqueOrThrow({ where: { id }, include: { payments: true } });
const cash = (amount: string, over = {}) => ({
  amount,
  method: "CASH",
  purpose: "BALANCE",
  paidOn: "",
  note: "",
  ...over,
});

describe("recordPayment", () => {
  it("records money in and out, and a crossed-out payment stops counting", async () => {
    const { id, totalVnd } = await book();
    expect(await recordPayment(db, id, cash("1,000,000"), undefined, NOW)).toMatchObject({
      ok: true,
      amountVnd: 1_000_000,
    });
    await recordPayment(db, id, cash("200.000", { purpose: "REFUND" }), undefined, NOW);
    let booking = await load(id);
    expect(rentalMoney([booking])).toMatchObject({
      receivedVnd: 800_000,
      dueVnd: totalVnd - 800_000,
    });

    const first = booking.payments.find((p) => p.amountVnd === 1_000_000)!;
    expect(await cancelPayment(db, first.id)).toEqual({ ok: true });
    expect((await cancelPayment(db, first.id)).ok).toBe(false);
    booking = await load(id);
    expect(booking.payments).toHaveLength(2);
    expect(rentalMoney([booking]).receivedVnd).toBe(-200_000);
  });

  it("refuses dollars, unknown choices and dates to come", async () => {
    const { id } = await book();
    for (const bad of [
      cash("300"),
      cash("300$"),
      cash("1,000,000", { method: "PAYPAL" }),
      cash("1,000,000", { purpose: "TIP" }),
      cash("1,000,000", { paidOn: "2026-10-12" }),
      cash("1,000,000", { paidOn: "nope" }),
    ]) {
      expect((await recordPayment(db, id, bad, undefined, NOW)).ok).toBe(false);
    }
    expect((await load(id)).payments).toHaveLength(0);
  });
});

describe("setAgreedPrice", () => {
  it("shares the price between the bikes, adds up exactly, and can be taken back", async () => {
    const rental = onlineBooking("", { source: "WALK_IN" });
    const result = await reserveBikes(db, rental, [
      { modelId: fleet.xr150.id, addOns: [] },
      { modelId: fleet.wave.id, addOns: [] },
    ]);
    if (!result.ok) throw new Error("not booked");
    const before = await Promise.all(result.bookingIds.map(load));

    expect(await setAgreedPrice(db, result.bookingIds, 3_333_333)).toEqual({ ok: true });
    const after = await Promise.all(result.bookingIds.map(load));
    expect(after.reduce((sum, b) => sum + b.totalVnd, 0)).toBe(3_333_333);
    for (const b of after) {
      expect(b.priceAgreed).toBe(true);
      expect(b.rentalVnd + b.oneWayFeeVnd + b.addOnsVnd).toBe(b.totalVnd);
      expect(b.depositVnd + b.balanceVnd).toBe(b.totalVnd);
    }

    await setAgreedPrice(db, result.bookingIds, null);
    const usual = await Promise.all(result.bookingIds.map(load));
    expect(usual.map((b) => b.totalVnd)).toEqual(before.map((b) => b.totalVnd));
  });

  it("can't be less than the one-way fee", async () => {
    const b = await book({ dropoffCity: "HANOI", endDate: "2026-12-10" });
    expect(b.oneWayFeeVnd).toBeGreaterThan(1000);
    expect((await setAgreedPrice(db, [b.id], b.oneWayFeeVnd - 1)).ok).toBe(false);
    expect((await setAgreedPrice(db, [b.id], b.oneWayFeeVnd)).ok).toBe(true);
  });

  it("moves by the usual price of the extra days when the rental is extended", async () => {
    const b = await book({ startDate: "2026-11-10", endDate: "2026-11-11" });
    await setAgreedPrice(db, [b.id], b.totalVnd - 50_000);
    const dates = { startDate: "2026-11-10", endDate: "2026-11-12" };
    expect((await changeDates(db, [b.id], dates, NOW)).ok).toBe(true);
    const after = await load(b.id);
    expect(after.totalVnd).toBe(b.totalVnd - 50_000 + fleet.xr150.dailyRate);
    expect(after.depositVnd + after.balanceVnd).toBe(after.totalVnd);
  });
});

describe("pick-up and return checklist", () => {
  it("saves both sides and refuses a return with fewer km", async () => {
    const { id } = await book();
    const pickup = { odometer: "24,500", helmets: "2", deposit: " 300$ ", workshopSent: true };
    expect(await savePickup(db, id, pickup, NOW)).toEqual({ ok: true });
    expect(await load(id)).toMatchObject({
      odometerOutKm: 24_500,
      helmetsOut: 2,
      depositNote: "300$",
      workshopSentAt: NOW,
    });
    const back = { odometer: "24400", helmets: "2", depositReturned: true };
    expect((await saveReturn(db, id, back, NOW)).ok).toBe(false);
    expect(await saveReturn(db, id, { ...back, odometer: "25800" }, NOW)).toEqual({ ok: true });
    expect(await load(id)).toMatchObject({ odometerInKm: 25_800, depositReturnedAt: NOW });
  });

  it("accepts an empty checklist and refuses nonsense", async () => {
    const { id } = await book();
    const empty = { odometer: "", helmets: "", deposit: "", workshopSent: false };
    expect(await savePickup(db, id, empty, NOW)).toEqual({ ok: true });
    expect((await savePickup(db, id, { ...empty, odometer: "lots" }, NOW)).ok).toBe(false);
    expect((await savePickup(db, id, { ...empty, helmets: "50" }, NOW)).ok).toBe(false);
  });
});

describe("enquiry to booking", () => {
  it("counts open enquiries and fills in the walk-in form", async () => {
    const sent = await createEnquiry(db, {
      kind: "GENERAL",
      name: "Test Rider",
      email: "rider@example.com",
      message: "Two bikes to Hanoi please, in December.",
      preferredStart: "2026-12-05",
      riders: "2",
    });
    expect(await openEnquiries(db)).toBe(1);
    expect(await bookingFromEnquiry(db, sent.enquiryId!)).toMatchObject({
      name: "Test Rider",
      startDate: "2026-12-05",
      note: "Enquiry (2 riders): Two bikes to Hanoi please, in December.",
    });
    expect(await bookingFromEnquiry(db, "missing")).toBeNull();
  });
});
