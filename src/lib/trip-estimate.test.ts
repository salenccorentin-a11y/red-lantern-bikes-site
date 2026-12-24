import { describe, expect, it } from "vitest";
import { addDays, parseIsoDate, toIsoDate } from "@/lib/dates";
import { quote } from "@/lib/pricing";
import { clampDays, estimateTrip, MAX_PLANNED_DAYS, parsePlannedDays } from "./trip-estimate";

const XR150 = {
  dailyRate: 420_000,
  weeklyRate: 370_000,
  threeWeekRate: 345_000,
  monthlyRate: 320_000,
  fortyFiveDayRate: 305_000,
};
const HANOI = { fee: 1_600_000, minDays: 12 };

describe("estimateTrip", () => {
  it("prices a two-week round trip at the weekly rate", () => {
    expect(estimateTrip(XR150, 14, null)).toEqual({
      days: 14,
      tierIndex: 1,
      dailyRate: 370_000,
      rentalVnd: 5_180_000,
      oneWayFeeVnd: 0,
      totalVnd: 5_180_000,
      savingVnd: 700_000,
      sameAsDays: null,
    });
  });

  it("adds the one-way fee once", () => {
    expect(estimateTrip(XR150, 21, HANOI)).toMatchObject({
      rentalVnd: 7_245_000,
      oneWayFeeVnd: 1_600_000,
      totalVnd: 8_845_000,
    });
  });

  it("makes a one-way trip at least the route's minimum length", () => {
    expect(estimateTrip(XR150, 3, HANOI).days).toBe(12);
  });

  it("says when a longer rental costs the same", () => {
    // 20 × 370,000 = 7,400,000 is more than 21 × 345,000 = 7,245,000.
    expect(estimateTrip(XR150, 20, null)).toMatchObject({
      tierIndex: 1,
      rentalVnd: 7_245_000,
      sameAsDays: 21,
    });
  });

  it("skips the tiers a model has no price for", () => {
    const rates = { ...XR150, threeWeekRate: null, fortyFiveDayRate: null };
    expect(estimateTrip(rates, 25, null).tierIndex).toBe(1);
    expect(estimateTrip(rates, 60, null).tierIndex).toBe(2);
  });

  it("always agrees with the booking's own price", () => {
    const start = parseIsoDate("2027-01-01")!;
    for (let days = 1; days <= MAX_PLANNED_DAYS; days++) {
      for (const oneWay of [null, HANOI]) {
        if (oneWay && days < oneWay.minDays) continue;
        const booked = quote({
          startDate: "2027-01-01",
          endDate: toIsoDate(addDays(start, days - 1)),
          rates: XR150,
          oneWay: oneWay && { minDays: oneWay.minDays, feeVnd: oneWay.fee },
          addOns: [],
          depositVnd: 1_500_000,
        });
        expect(booked.ok && booked.quote.totalVnd).toBe(estimateTrip(XR150, days, oneWay).totalVnd);
      }
    }
  });
});

describe("planned days", () => {
  it("keeps the counter between the minimum and the maximum", () => {
    expect(clampDays(0)).toBe(1);
    expect(clampDays(500)).toBe(MAX_PLANNED_DAYS);
    expect(clampDays(5, 7)).toBe(7);
    expect(clampDays(Number.NaN)).toBe(1);
  });

  it("reads ?days= and ignores anything odd", () => {
    expect(parsePlannedDays("14")).toBe(14);
    for (const bad of [null, "", "0", "-3", "91", "1.5", "abc", "014"]) {
      expect(parsePlannedDays(bad)).toBeNull();
    }
  });
});
