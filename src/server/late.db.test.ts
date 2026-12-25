// Bikes that are late, a return pressed by mistake, and giving a booking
// another bike.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addDays, toIsoDate } from "@/lib/dates";
import { availabilityByModel } from "@/server/availability";
import { bikesToSwapTo, swapBike } from "@/server/bike-swap";
import { changeDates, checkIn, checkOut, undoCheckIn } from "@/server/booking-admin";
import { reserveBike } from "@/server/bookings";
import { lateReturns, loadCalendar } from "@/server/calendar";
import { oilList } from "@/server/oil";
import { createTestClient, day, resetDatabase } from "@/test/db";
import { onlineBooking, seededFleet } from "@/test/fixtures";

const db = createTestClient();
let fleet: Awaited<ReturnType<typeof seededFleet>>;

beforeEach(async () => {
  await resetDatabase(db);
  fleet = await seededFleet(db);
});
afterAll(() => db.$disconnect());

const onDay = (iso: string) => new Date(`${iso}T03:00:00Z`);

async function rent(modelId: string, startDate: string, endDate: string, now = startDate) {
  return reserveBike(
    db,
    onlineBooking(modelId, { source: "WALK_IN", startDate, endDate, now: onDay(now) }),
  );
}
async function rented(modelId: string, startDate: string, endDate: string, now = startDate) {
  const result = await rent(modelId, startDate, endDate, now);
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.booking;
}
/** The only Versys, out from 10 to 12 November and not back. */
async function lateVersys() {
  const booking = await rented(fleet.versys.id, "2026-11-10", "2026-11-12");
  await checkOut(db, booking.id, onDay("2026-11-10"));
  return booking;
}
async function blocks(bookingId: string) {
  const rows = await db.bikeOccupancy.findMany({
    where: { bookingId, releasedAt: null, kind: "BOOKING" },
    include: { bike: { select: { plate: true } } },
    orderBy: { startDate: "asc" },
  });
  return rows.map((o) => `${o.bike.plate} ${toIsoDate(o.startDate)}..${toIsoDate(o.endDate)}`);
}

describe("a late bike", () => {
  it("can't be booked for today or tomorrow, but can for later", async () => {
    const late = await lateVersys();
    const now = onDay("2026-11-20");
    const free = async (startDate: string, endDate: string) =>
      (
        await availabilityByModel(
          db,
          { startDate, endDate, pickupCity: "SAIGON", dropoffCity: "SAIGON" },
          now,
        )
      ).get(fleet.versys.id) ?? 0;
    expect(await free("2026-11-20", "2026-11-22")).toBe(0);
    expect(await free("2026-11-21", "2026-11-23")).toBe(0);
    expect(await free("2026-11-22", "2026-11-24")).toBe(1);

    const refused = await rent(fleet.versys.id, "2026-11-20", "2026-11-22");
    expect(refused).toMatchObject({ ok: false, error: { code: "NO_BIKE_AVAILABLE" } });

    // Back at last: free at once.
    await checkIn(db, late.id, now);
    expect(await free("2026-11-20", "2026-11-22")).toBe(1);
  });

  it("is on the late list with the next customer, on the calendar, and keeps its oil reminder", async () => {
    const next = await rented(fleet.versys.id, "2026-11-21", "2026-11-24", "2026-11-01");
    await lateVersys();
    const today = day("2026-11-20");
    const [row] = await lateReturns(db, today);
    expect(row).toMatchObject({ daysLate: 8, next: { id: next.id } });

    const calendar = await loadCalendar(db, addDays(today, -2), 21, today);
    const late = calendar.find((b) => b.id === row.bikeId)!.late!;
    expect(toIsoDate(late.endDate)).toBe("2026-11-20"); // not over the next booking

    expect((await oilList(db, onDay("2026-11-20")))[0]).toMatchObject({
      endingSoon: false,
      due: true,
      daysLate: 8,
    });
    expect(await lateReturns(db, day("2026-11-12"))).toEqual([]);
  });

  it("can't go out with the next customer before it's back", async () => {
    const next = await rented(fleet.versys.id, "2026-11-21", "2026-11-24", "2026-11-01");
    const late = await lateVersys();
    const refused = await checkOut(db, next.id, onDay("2026-11-21"));
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error).toContain("still out with");

    await checkIn(db, late.id, onDay("2026-11-21"));
    expect(await checkOut(db, next.id, onDay("2026-11-21"))).toEqual({ ok: true });
  });
});

describe("undoCheckIn", () => {
  it("puts an early return back on the road with all its days", async () => {
    const booking = await rented(fleet.versys.id, "2026-11-10", "2026-11-17");
    await checkOut(db, booking.id, onDay("2026-11-10"));
    const before = await blocks(booking.id);
    await checkIn(db, booking.id, onDay("2026-11-12"));
    expect(await blocks(booking.id)).not.toEqual(before);

    expect(await undoCheckIn(db, [booking.id])).toEqual({ ok: true });
    expect(await blocks(booking.id)).toEqual(before);
    expect(await db.booking.findUniqueOrThrow({ where: { id: booking.id } })).toMatchObject({
      status: "CHECKED_OUT",
      checkedInAt: null,
    });
  });

  it("is refused when the bike was booked meanwhile, or the rental is archived", async () => {
    const booking = await rented(fleet.versys.id, "2026-11-10", "2026-11-17");
    await checkOut(db, booking.id, onDay("2026-11-10"));
    await checkIn(db, booking.id, onDay("2026-11-12"));
    const other = await rented(fleet.versys.id, "2026-11-15", "2026-11-16", "2026-11-12");
    const refused = await undoCheckIn(db, [booking.id]);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error).toContain(other.reference);
    expect((await db.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe(
      "COMPLETED",
    );

    await db.booking.update({ where: { id: booking.id }, data: { archivedAt: new Date() } });
    expect((await undoCheckIn(db, [booking.id])).ok).toBe(false);
  });
});

describe("swapBike", () => {
  const plateOf = async (bikeId: string | null) =>
    (await db.bike.findUniqueOrThrow({ where: { id: bikeId! } })).plate;

  it("moves a booking not picked up yet to another bike, same model offered first", async () => {
    const booking = await rented(fleet.cb150x.id, "2026-11-10", "2026-11-12", "2026-11-01");
    const choices = await bikesToSwapTo(db, booking.id, onDay("2026-11-01"));
    expect(choices[0]).toMatchObject({ modelId: fleet.cb150x.id, sameModel: true });
    expect(choices.some((b) => b.id === booking.bikeId)).toBe(false);

    const result = await swapBike(db, booking.id, { bikeId: choices[0].id }, onDay("2026-11-01"));
    expect(result.ok).toBe(true);
    expect(await blocks(booking.id)).toEqual([`${choices[0].plate} 2026-11-10..2026-11-12`]);
    const after = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(after).toMatchObject({ bikeId: choices[0].id, totalVnd: booking.totalVnd });
    expect(after.staffNote).toContain("bike changed from");
  });

  it("splits the days when a bike breaks down on the road, and blocks it for repair", async () => {
    const booking = await rented(fleet.versys.id, "2026-11-10", "2026-11-17");
    await checkOut(db, booking.id, onDay("2026-11-10"));
    const old = await plateOf(booking.bikeId);
    const [other] = await bikesToSwapTo(db, booking.id, onDay("2026-11-13"));
    const swapped = await swapBike(
      db,
      booking.id,
      { bikeId: other.id, repairUntil: "2026-11-20" },
      onDay("2026-11-13"),
    );
    expect(swapped.ok).toBe(true);
    const split = [`${old} 2026-11-10..2026-11-13`, `${other.plate} 2026-11-13..2026-11-17`];
    expect((await blocks(booking.id)).sort()).toEqual([...split].sort());
    const repair = await db.bikeOccupancy.findFirstOrThrow({ where: { kind: "MAINTENANCE" } });
    expect(repair.bikeId).toBe(booking.bikeId);
    expect(toIsoDate(repair.startDate)).toBe("2026-11-14");
    expect(toIsoDate(repair.endDate)).toBe("2026-11-20");

    // Extending afterwards only moves the new bike's days.
    const longer = { startDate: "2026-11-10", endDate: "2026-11-19" };
    expect((await changeDates(db, [booking.id], longer, onDay("2026-11-14"))).ok).toBe(true);
    expect((await blocks(booking.id)).sort()).toEqual(
      [split[0], `${other.plate} 2026-11-13..2026-11-19`].sort(),
    );

    // Returned by mistake, then undone: the first bike isn't given days again.
    await checkIn(db, booking.id, onDay("2026-11-15"));
    expect(await undoCheckIn(db, [booking.id])).toEqual({ ok: true });
    expect((await blocks(booking.id)).sort()).toEqual(
      [split[0], `${other.plate} 2026-11-13..2026-11-19`].sort(),
    );
  });

  it("can be swapped back on the same day", async () => {
    const booking = await rented(fleet.versys.id, "2026-11-10", "2026-11-17");
    await checkOut(db, booking.id, onDay("2026-11-10"));
    const now = onDay("2026-11-13");
    const [other] = await bikesToSwapTo(db, booking.id, now);
    expect((await swapBike(db, booking.id, { bikeId: other.id }, now)).ok).toBe(true);
    expect((await swapBike(db, booking.id, { bikeId: booking.bikeId! }, now)).ok).toBe(true);
    const after = await db.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(after.bikeId).toBe(booking.bikeId);
  });

  it("changes nothing when the bike is taken, the repair clashes or the rental is late", async () => {
    const booking = await rented(fleet.versys.id, "2026-11-10", "2026-11-12", "2026-11-01");
    const taken = await rented(fleet.cb150x.id, "2026-11-11", "2026-11-13", "2026-11-01");
    const before = await blocks(booking.id);
    const now = onDay("2026-11-01");
    expect((await swapBike(db, booking.id, { bikeId: taken.bikeId! }, now)).ok).toBe(false);

    await rented(fleet.versys.id, "2026-11-20", "2026-11-22", "2026-11-01");
    const [free] = await bikesToSwapTo(db, booking.id, now);
    const clash = await swapBike(
      db,
      booking.id,
      { bikeId: free.id, repairUntil: "2026-11-25" },
      now,
    );
    expect(clash.ok).toBe(false);
    expect(await blocks(booking.id)).toEqual(before);

    await checkOut(db, booking.id, onDay("2026-11-10"));
    expect(await bikesToSwapTo(db, booking.id, onDay("2026-11-15"))).toEqual([]);
    const late = await swapBike(db, booking.id, { bikeId: free.id }, onDay("2026-11-15"));
    expect(late.ok).toBe(false);
  });
});
