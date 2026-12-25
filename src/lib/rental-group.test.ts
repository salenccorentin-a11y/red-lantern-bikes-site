import { describe, expect, it } from "vitest";
import { groupRentals, mergeNotes, pricePerBike } from "@/lib/rental-group";

const day = (n: number) => new Date(Date.UTC(2026, 10, n));
const b = (id: string, over = {}) => ({
  id,
  notionUrl: null,
  customerId: "c1",
  startDate: day(1),
  endDate: day(5),
  ...over,
});

describe("groupRentals", () => {
  it("puts bikes of the same customer and dates together", () => {
    const groups = groupRentals([
      b("1"),
      b("2"),
      b("3", { endDate: day(6) }),
      b("4", { customerId: null }),
      b("5", { customerId: null }),
    ]);
    expect(groups.map((g) => g.map((x) => x.id))).toEqual([["1", "2"], ["3"], ["4"], ["5"]]);
  });
  it("follows the Notion row first", () => {
    const groups = groupRentals([b("1", { notionUrl: "x" }), b("2", { notionUrl: "x" }), b("3")]);
    expect(groups.map((g) => g.length)).toEqual([2, 1]);
  });
});

describe("mergeNotes", () => {
  it("shows a shared note once and different notes per bike", () => {
    expect(
      mergeNotes([
        { bike: "A", text: "Yes " },
        { bike: "B", text: "Yes" },
      ]),
    ).toBe("Yes");
    expect(
      mergeNotes([
        { bike: "A", text: null },
        { bike: "B", text: "300$" },
      ]),
    ).toBe("300$");
    expect(
      mergeNotes([
        { bike: "A", text: "300$" },
        { bike: "B", text: "Passport" },
      ]),
    ).toBe("A: 300$\nB: Passport");
    expect(mergeNotes([{ bike: "A", text: " " }])).toBeNull();
  });
});

describe("pricePerBike", () => {
  it("gives one price per line, without the bike's name, even when they're equal", () => {
    expect(
      pricePerBike([
        { vnd: 1_960_000, note: "1.960.000₫ x2 + 2.310.000" },
        { vnd: 1_960_000, note: null },
      ]),
    ).toBe("1.960.000₫\n1.960.000₫");
  });
  it("falls back to the words of a bike with no amount, and keeps the lines in step", () => {
    expect(
      pricePerBike([
        { vnd: 0, note: "150$" },
        { vnd: 2_000_000, note: null },
        { vnd: 0, note: null },
      ]),
    ).toBe("150$\n2.000.000₫\n–");
  });
  it("shows words about the whole rental once, and different words one per line", () => {
    const words = (...notes: (string | null)[]) => pricePerBike(notes.map((note) => ({ note })));
    expect(words("225$ x2", "225$ x2")).toBe("225$ x2");
    expect(words("300$", "Passport")).toBe("300$\nPassport");
    expect(words(null, " ")).toBeNull();
  });
});
