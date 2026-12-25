import { describe, expect, it } from "vitest";
import { isPaid, parseVnd, rentalAmounts, splitVnd } from "@/lib/rental-money";

describe("rentalAmounts", () => {
  it("splits a price into rental (extras included), insurance and transfer", () => {
    expect(
      rentalAmounts({
        oneWayFeeVnd: 1_600_000,
        totalVnd: 5_000_000,
        addOns: [
          { totalVnd: 400_000, addOn: { slug: "insurance" } },
          { totalVnd: 100_000, addOn: { slug: "full-face-helmet" } },
        ],
      }),
    ).toEqual({
      rentalVnd: 3_000_000,
      insuranceVnd: 400_000,
      transferVnd: 1_600_000,
      totalVnd: 5_000_000,
    });
  });
  it("is paid once the bike has gone out", () => {
    const paid = ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_OUT", "COMPLETED", "CANCELLED"];
    expect(paid.filter((status) => isPaid({ status }))).toEqual(["CHECKED_OUT", "COMPLETED"]);
  });
});

describe("splitVnd", () => {
  it("shares by weight and always adds up", () => {
    expect(splitVnd(1_000_001, [1, 1, 1]).reduce((a, b) => a + b)).toBe(1_000_001);
    expect(splitVnd(3_000_000, [2_000_000, 1_000_000])).toEqual([2_000_000, 1_000_000]);
    expect(splitVnd(100_001, [0, 5])).toEqual([0, 100_001]);
  });
  it("shares equally without weights, and handles refunds", () => {
    expect(splitVnd(300_000, [0, 0])).toEqual([150_000, 150_000]);
    expect(splitVnd(-100_001, [1, 1]).reduce((a, b) => a + b)).toBe(-100_001);
    expect(splitVnd(1000, [])).toEqual([]);
  });
});

describe("parseVnd", () => {
  it("reads the ways staff write amounts", () => {
    for (const text of ["1500000", "1,500,000", "1.500.000", "1 500 000", "1,500,000₫"]) {
      expect(parseVnd(text), text).toBe(1_500_000);
    }
  });
  it("refuses dollars, typos and negative amounts", () => {
    for (const text of ["", "300", "300$", "1,50", "1.5", "-1500000", "abc", "1,500,00"]) {
      expect(parseVnd(text), text).toBeNull();
    }
  });
});
