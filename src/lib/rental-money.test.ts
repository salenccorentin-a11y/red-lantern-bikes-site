import { describe, expect, it } from "vitest";
import { parseVnd, rentalMoney, splitVnd, type PricedBooking } from "@/lib/rental-money";

const booking = (over: Partial<PricedBooking> = {}): PricedBooking => ({
  status: "CONFIRMED",
  oneWayFeeVnd: 1_600_000,
  totalVnd: 5_000_000,
  addOns: [
    { totalVnd: 400_000, addOn: { slug: "insurance" } },
    { totalVnd: 100_000, addOn: { slug: "full-face-helmet" } },
  ],
  ...over,
});

describe("rentalMoney", () => {
  it("splits a price into rental (extras included), insurance and transfer", () => {
    expect(rentalMoney([booking()])).toEqual({
      rentalVnd: 3_000_000,
      insuranceVnd: 400_000,
      transferVnd: 1_600_000,
      totalVnd: 5_000_000,
      paid: false,
    });
  });
  it("adds up the bikes, and is paid once every bike has gone out", () => {
    const plain = { oneWayFeeVnd: 0, addOns: [], totalVnd: 1_000_000 };
    const out = booking({ ...plain, status: "CHECKED_OUT" });
    expect(rentalMoney([out, booking(plain)])).toMatchObject({ totalVnd: 2_000_000, paid: false });
    expect(rentalMoney([out, booking({ ...plain, status: "COMPLETED" })]).paid).toBe(true);
    expect(rentalMoney([]).paid).toBe(false);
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
