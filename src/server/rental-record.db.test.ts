// The rental record and agreed prices typed by staff, and the pick-up/return checklist.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { rentalAmounts } from "@/lib/rental-money";
import { setAgreedPrice } from "@/server/agreed-price";
import { changeDates } from "@/server/booking-admin";
import { reserveBike, reserveBikes } from "@/server/bookings";
import { bookingFromEnquiry, createEnquiry, openEnquiries } from "@/server/enquiries";
import { savePickup, saveReturn } from "@/server/handover";
import { saveRentalRecord } from "@/server/rental-record";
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
  db.booking.findUniqueOrThrow({
    where: { id },
    include: { addOns: { include: { addOn: { select: { slug: true } } } } },
  });

/** Saves the record as the form does: what isn't given stays as shown. */
async function record(
  id: string,
  typed: { rental?: string; insurance?: string; transfer?: string },
  notes = "",
) {
  const now = rentalAmounts(await load(id));
  const amount = (text: string | undefined, vnd: number) => {
    const was = vnd > 0 ? String(vnd) : "";
    return { typed: text ?? was, was };
  };
  return saveRentalRecord(db, id, {
    money: {
      rental: amount(typed.rental, now.rentalVnd),
      insurance: amount(typed.insurance, now.insuranceVnd),
      transfer: amount(typed.transfer, now.transferVnd),
    },
    deposit: " 300$ ",
    helmet: "",
    notes,
    problems: "",
  });
}

function expectAddsUp(b: Awaited<ReturnType<typeof load>>) {
  expect(b.addOns.reduce((sum, a) => sum + a.totalVnd, 0)).toBe(b.addOnsVnd);
  expect(b.rentalVnd + b.oneWayFeeVnd + b.addOnsVnd).toBe(b.totalVnd);
  expect(b.depositVnd + b.balanceVnd).toBe(b.totalVnd);
}

describe("saveRentalRecord", () => {
  it("leaves the price alone when only the notes change", async () => {
    const before = await book();
    expect(await record(before.id, {}, "Likes red bikes")).toEqual({ ok: true });
    expect(await load(before.id)).toMatchObject({
      staffNote: "Likes red bikes",
      depositNote: "300$",
      totalVnd: before.totalVnd,
      priceAgreed: false,
    });
  });

  it("records rental, insurance and transfer, and the price adds up", async () => {
    const { id } = await book();
    const typed = { rental: "1.500.000", insurance: "260,000", transfer: "1600000" };
    expect(await record(id, typed)).toEqual({ ok: true });
    let b = await load(id);
    expect(rentalAmounts(b)).toEqual({
      rentalVnd: 1_500_000,
      insuranceVnd: 260_000,
      transferVnd: 1_600_000,
      totalVnd: 3_360_000,
    });
    expect(b.priceAgreed).toBe(true);
    expectAddsUp(b);

    await record(id, { insurance: "300.000" });
    b = await load(id);
    expect(b.addOns).toHaveLength(1);
    expect(rentalAmounts(b)).toMatchObject({ rentalVnd: 1_500_000, insuranceVnd: 300_000 });

    await record(id, { insurance: "", transfer: "0" });
    b = await load(id);
    expect(b.addOns).toHaveLength(0);
    expect(b.totalVnd).toBe(1_500_000);
    expectAddsUp(b);
  });

  it("counts helmets and the like in the rental amount", async () => {
    const extra = await db.addOn.findFirstOrThrow({ where: { slug: { not: "insurance" } } });
    const { id, addOnsVnd } = await book({ addOns: [{ addOnId: extra.id, quantity: 1 }] });
    expect(addOnsVnd).toBeGreaterThan(0);
    await record(id, { rental: "2.000.000" });
    const b = await load(id);
    expect(rentalAmounts(b).rentalVnd).toBe(2_000_000);
    expect(b.addOnsVnd).toBe(addOnsVnd);
    expectAddsUp(b);
  });

  it("goes back to the usual price when the rental amount is emptied", async () => {
    const before = await book();
    await record(before.id, { rental: "1.000.000" });
    await record(before.id, { rental: "" });
    expect(await load(before.id)).toMatchObject({
      totalVnd: before.totalVnd,
      priceAgreed: false,
    });
  });

  it("refuses dollars and saves nothing", async () => {
    const { id, totalVnd } = await book();
    for (const bad of [{ rental: "350$" }, { insurance: "5" }, { transfer: "60$" }]) {
      expect((await record(id, bad, "lost?")).ok).toBe(false);
    }
    expect(await load(id)).toMatchObject({ totalVnd, staffNote: null });
  });

  it("doesn't bring an old price back from a page left open", async () => {
    const before = await book({ startDate: "2026-11-10", endDate: "2026-11-11" });
    const opened = String(before.totalVnd);
    const dates = { startDate: "2026-11-10", endDate: "2026-11-13" };
    expect((await changeDates(db, [before.id], dates, NOW)).ok).toBe(true);
    const longer = (await load(before.id)).totalVnd;
    expect(longer).toBeGreaterThan(before.totalVnd);
    const same = { typed: "", was: "" };
    await saveRentalRecord(db, before.id, {
      money: { rental: { typed: opened, was: opened }, insurance: same, transfer: same },
      deposit: "",
      helmet: "",
      notes: "a note",
      problems: "",
    });
    expect((await load(before.id)).totalVnd).toBe(longer);
  });

  it("keeps a corrected insurance when the rental is extended", async () => {
    const { id } = await book({ startDate: "2026-11-10", endDate: "2026-11-11" });
    await record(id, { insurance: "200.000" });
    const [line] = (await load(id)).addOns;
    const dates = { startDate: "2026-11-10", endDate: "2026-11-12" };
    expect((await changeDates(db, [id], dates, NOW)).ok).toBe(true);
    const after = await load(id);
    expect(rentalAmounts(after).insuranceVnd).toBe(200_000 + line.unitPrice);
    expectAddsUp(after);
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
    const pickup = { odometer: "24,500", helmets: "2", workshopSent: true };
    expect(await savePickup(db, id, pickup, NOW)).toEqual({ ok: true });
    expect(await load(id)).toMatchObject({
      odometerOutKm: 24_500,
      helmetsOut: 2,
      workshopSentAt: NOW,
    });
    const back = { odometer: "24400", helmets: "2", depositReturned: true };
    expect((await saveReturn(db, id, back, NOW)).ok).toBe(false);
    expect(await saveReturn(db, id, { ...back, odometer: "25800" }, NOW)).toEqual({ ok: true });
    expect(await load(id)).toMatchObject({ odometerInKm: 25_800, depositReturnedAt: NOW });
  });

  it("accepts an empty checklist and refuses nonsense", async () => {
    const { id } = await book();
    const empty = { odometer: "", helmets: "", workshopSent: false };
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
