import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { NotionRental } from "@/lib/notion-import";
import { importNotionRentals } from "@/server/notion-import";
import { syncNotionRentals } from "@/server/notion-sync";
import { archiveRental, listRentals, markRentalReturned, unarchiveRental } from "@/server/rentals";
import { saveRentalRecord } from "@/server/rental-record";
import { createTestClient, resetDatabase } from "@/test/db";
import { seededFleet } from "@/test/fixtures";

const db = createTestClient();

beforeEach(async () => {
  await resetDatabase(db);
  await seededFleet(db);
});
afterAll(() => db.$disconnect());

const row = (over: Partial<NotionRental> = {}): NotionRental => ({
  url: "https://app.notion.com/row-1",
  name: "Markus",
  status: "On the road",
  bike: "2x XR150",
  start: "2026-11-20",
  end: "2026-12-05",
  destination: "Ha Noi",
  paid: "323$ x 2",
  transfer: "60$ x2",
  deposit: "900e Coco",
  insurance: "Yes",
  helmet: "2FF 20$",
  ...over,
});

const NOW = new Date("2026-11-25T03:00:00Z");

describe("rental list", () => {
  it("shows a rental of two bikes as one row with Notion's columns, newest first", async () => {
    await importNotionRentals(db, [
      row(),
      row({
        url: "https://app.notion.com/row-2",
        name: "Lo",
        bike: "CB125",
        start: "2026-10-26",
        end: "2026-11-24",
        destination: "Nha Trang",
      }),
    ]);
    const rows = await listRentals(db, "active");
    expect(rows.map((r) => r.name)).toEqual(["Markus", "Lo"]);
    expect(rows[0]).toMatchObject({
      status: "On the road",
      days: 16,
      destination: "Hanoi",
      rental: "323$ x 2",
      deposit: "900e Coco",
      helmet: "2FF 20$",
    });
    expect(rows[0].bikes).toHaveLength(2);
    expect(rows[1].destination).toBe("Nha Trang");
  });

  it("archives a rental only once the bikes are back", async () => {
    await importNotionRentals(db, [row()]);
    const [r] = await listRentals(db, "active");
    expect(await archiveRental(db, r.ids, NOW)).toMatchObject({ ok: false });

    expect(await markRentalReturned(db, r.ids, NOW)).toMatchObject({ ok: true });
    const [back] = await listRentals(db, "active");
    expect(back.status).toBe("Returned");

    expect(await archiveRental(db, r.ids, NOW)).toEqual({ ok: true });
    expect(await listRentals(db, "active")).toHaveLength(0);
    expect(await listRentals(db, "archive")).toHaveLength(1);

    await unarchiveRental(db, r.ids);
    expect(await listRentals(db, "active")).toHaveLength(1);
  });

  it("keeps every bike of the rental in the row when the search matches one plate", async () => {
    await importNotionRentals(db, [
      row(),
      row({ url: "https://app.notion.com/row-2", name: "Lo", bike: "CB125" }),
    ]);
    const all = await listRentals(db, "active");
    const markus = all.find((r) => r.name === "Markus")!;
    const found = await listRentals(db, "active", markus.bikes[1].plate!);
    expect(found).toHaveLength(1);
    expect([...found[0].ids].sort()).toEqual([...markus.ids].sort());
  });

  it("shows the notes of every bike, and once when they're the same", async () => {
    await importNotionRentals(db, [row()]);
    const [before] = await listRentals(db, "active");
    expect(before.deposit).toBe("900e Coco");

    const [one, two] = before.bikes;
    await db.booking.update({
      where: { id: two.id },
      data: { depositNote: "Passport", helmetNote: "No" },
    });
    const [after] = await listRentals(db, "active");
    expect(after.helmet).toBe(`${one.plate}: 2FF 20$\n${two.plate}: No`);
    // Money columns: one line per bike, without the plates.
    expect(after.deposit).toBe("900e Coco\nPassport");
  });

  it("says how many days late, and whether the deposit went back", async () => {
    await importNotionRentals(db, [row({ end: "2026-11-23" })]);
    const [late] = await listRentals(db, "active", "", NOW);
    expect(late).toMatchObject({ daysLate: 2, depositHeld: false });

    const returned = await markRentalReturned(db, late.ids, NOW);
    expect(returned).toMatchObject({ ok: true });
    const [back] = await listRentals(db, "active", "", NOW);
    expect(back).toMatchObject({ status: "Returned", daysLate: 0, depositHeld: true });

    await db.booking.updateMany({ data: { depositReturnedAt: NOW } });
    expect((await listRentals(db, "active", "", NOW))[0].depositHeld).toBe(false);
  });

  it("saves the rental record from the booking page", async () => {
    await importNotionRentals(db, [row({ bike: "XR150" })]);
    const [r] = await listRentals(db, "active");
    await saveRentalRecord(db, r.firstId, {
      money: {
        rental: { typed: "1.800.000", was: "" },
        insurance: { typed: "", was: "" },
        transfer: { typed: "", was: "" },
      },
      deposit: "Passport",
      helmet: "",
      notes: "Side box",
      problems: "80k spark plug",
    });
    const [after] = await listRentals(db, "active");
    expect(after).toMatchObject({
      rental: "1.800.000₫", // instead of Notion's words
      deposit: "Passport",
      notes: "Side box",
      problems: "80k spark plug",
    });
  });
});

describe("Notion sync", () => {
  it("updates the record, oil and status of rentals already on the site", async () => {
    await importNotionRentals(db, [row({ status: "Upcoming" })]);
    const report = await syncNotionRentals(
      db,
      [
        row({
          problems: "80k spark plug",
          oilChangedOn: "2026-11-24",
          notes: "Riding with a friend",
        }),
      ],
      { now: NOW },
    );
    expect(report[0].changes.join("; ")).toMatch(/problems on the way.*now on the road/);
    const bookings = await db.booking.findMany({ where: { notionUrl: row().url } });
    expect(bookings).toHaveLength(2);
    for (const b of bookings) {
      expect(b).toMatchObject({ status: "CHECKED_OUT", problemsNote: "80k spark plug" });
      expect(b.oilChangedOn?.toISOString().slice(0, 10)).toBe("2026-11-24");
      expect(b.staffNote).toContain("Riding with a friend");
    }
  });

  it("checks in rentals returned in Notion, adds new ones, and skips old returned ones", async () => {
    await importNotionRentals(db, [row()]);
    const report = await syncNotionRentals(
      db,
      [
        row({ status: "Returned" }),
        row({
          url: "https://app.notion.com/new",
          name: "Felix",
          bike: "Wave",
          start: "2026-11-23",
          end: "2026-12-17",
        }),
        row({
          url: "https://app.notion.com/old",
          name: "Old",
          bike: "Wave",
          status: "Returned",
          start: "2026-01-02",
          end: "2026-01-09",
        }),
      ],
      { now: NOW },
    );
    expect(report.map((l) => l.name)).toEqual(["Markus", "Felix"]);
    const markus = await db.booking.findMany({ where: { notionUrl: row().url } });
    expect(markus.every((b) => b.status === "COMPLETED")).toBe(true);
    expect(
      await db.booking.count({ where: { customerName: "Felix", status: "CHECKED_OUT" } }),
    ).toBe(1);
    expect(await db.booking.count({ where: { customerName: "Old" } })).toBe(0);
  });

  it("changes nothing in a dry run, reports date changes and rows gone from Notion", async () => {
    await importNotionRentals(db, [
      row(),
      row({ url: "https://app.notion.com/gone", name: "Gone", bike: "Wave" }),
    ]);
    const report = await syncNotionRentals(db, [row({ end: "2026-12-08", paid: "400$" })], {
      dryRun: true,
      now: NOW,
    });
    expect(report[0].changes.join("; ")).toMatch(/updated paid.*dates differ/);
    expect(report[1]).toMatchObject({ name: "Gone" });
    expect(report[1].changes[0]).toMatch(/not found in Notion/);
    const b = await db.booking.findFirstOrThrow({ where: { notionUrl: row().url } });
    expect(b.paidNote).toBe("323$ x 2");
  });
});

describe("order of the current list", () => {
  it("puts started rentals first, then upcoming, both soonest start first", async () => {
    const { splitByStart } = await import("@/server/rentals");
    await importNotionRentals(db, [
      row({ url: "u1", name: "Lo", bike: "CB125", start: "2026-10-26", end: "2026-11-24" }),
      row({ url: "u2", name: "Felix", bike: "Wave", start: "2026-11-23", end: "2026-12-17" }),
      row({
        url: "u3",
        name: "Anita",
        bike: "Wave",
        status: "Upcoming",
        start: "2027-05-03",
        end: "2027-05-27",
      }),
      row({
        url: "u4",
        name: "Seb",
        bike: "Versys",
        status: "Upcoming",
        start: "2026-12-07",
        end: "2026-12-16",
      }),
    ]);
    const { started, upcoming } = splitByStart(await listRentals(db, "active"));
    expect(started.map((r) => r.name)).toEqual(["Lo", "Felix"]);
    expect(upcoming.map((r) => r.name)).toEqual(["Seb", "Anita"]);
  });
});
