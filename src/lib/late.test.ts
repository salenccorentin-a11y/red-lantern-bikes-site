import { describe, expect, it } from "vitest";
import { daysLate, lateLabel, lateSpan } from "@/lib/late";
import { parseIsoDate, toIsoDate } from "@/lib/dates";

const d = (iso: string) => parseIsoDate(iso)!;
const span = (a: string, b: string) => ({ startDate: d(a), endDate: d(b) });
const show = (s: ReturnType<typeof lateSpan>) =>
  s && `${toIsoDate(s.startDate)}..${toIsoDate(s.endDate)}`;
const today = d("2026-12-25");

describe("daysLate", () => {
  it("counts from the day after the return date", () => {
    expect(daysLate(d("2026-12-25"), today)).toBe(0);
    expect(daysLate(d("2026-12-26"), today)).toBe(0);
    expect(daysLate(d("2026-12-22"), today)).toBe(3);
    expect(lateLabel(1)).toBe("1 day late");
    expect(lateLabel(3)).toBe("3 days late");
  });
});

describe("lateSpan", () => {
  it("runs from the day after the return date to tomorrow", () => {
    expect(show(lateSpan(d("2026-12-22"), [], today))).toBe("2026-12-23..2026-12-26");
    expect(lateSpan(today, [], today)).toBeNull();
  });
  it("makes room for cleaning days and the next booking", () => {
    const others = [span("2026-12-26", "2026-12-30"), span("2026-12-23", "2026-12-23")];
    expect(show(lateSpan(d("2026-12-22"), others, today))).toBe("2026-12-24..2026-12-25");
  });
  it("shows nothing when someone else's days cover it", () => {
    expect(lateSpan(d("2026-12-22"), [span("2026-12-23", "2027-01-05")], today)).toBeNull();
  });
  it("ignores the rental's own days and later bookings", () => {
    const others = [span("2026-12-10", "2026-12-22"), span("2027-01-10", "2027-01-12")];
    expect(show(lateSpan(d("2026-12-22"), others, today))).toBe("2026-12-23..2026-12-26");
  });
});
