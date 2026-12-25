import { describe, expect, it } from "vitest";
import { parseVnd, rentalMoney, splitVnd, type PaymentLine } from "@/lib/rental-money";

const pay = (
  amountVnd: number,
  purpose: PaymentLine["purpose"] = "BALANCE",
  status: PaymentLine["status"] = "PAID",
): PaymentLine => ({ amountVnd, purpose, status });

describe("rentalMoney", () => {
  it("takes the payments off the price of all the bikes together", () => {
    expect(
      rentalMoney([
        { totalVnd: 3_000_000, payments: [pay(500_000, "DEPOSIT"), pay(2_000_000)] },
        { totalVnd: 2_000_000, payments: [] },
      ]),
    ).toEqual({
      totalVnd: 5_000_000,
      receivedVnd: 2_500_000,
      dueVnd: 2_500_000,
      hasPayments: true,
    });
  });
  it("doesn't count late fees or damage as paying for the rental", () => {
    const money = rentalMoney([
      { totalVnd: 1_000_000, payments: [pay(300_000, "EXTRA"), pay(200_000, "DAMAGE")] },
    ]);
    expect(money).toMatchObject({ receivedVnd: 500_000, dueVnd: 1_000_000 });
  });
  it("puts refunds back and ignores crossed-out payments", () => {
    const money = rentalMoney([
      {
        totalVnd: 1_000_000,
        payments: [pay(1_000_000), pay(-200_000, "REFUND"), pay(900_000, "BALANCE", "CANCELLED")],
      },
    ]);
    expect(money).toMatchObject({ receivedVnd: 800_000, dueVnd: 200_000 });
  });
  it("doesn't guess what's due while a bike has no price", () => {
    expect(rentalMoney([{ totalVnd: 0, payments: [] }]).dueVnd).toBeNull();
    expect(
      rentalMoney([
        { totalVnd: 1_000_000, payments: [] },
        { totalVnd: 0, payments: [] },
      ]).dueVnd,
    ).toBeNull();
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
