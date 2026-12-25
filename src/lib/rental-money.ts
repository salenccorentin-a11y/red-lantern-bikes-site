// What a rental costs, what was received, and what's still to pay. Pure.

export type PaymentLine = {
  amountVnd: number;
  purpose: "DEPOSIT" | "BALANCE" | "EXTRA" | "DAMAGE" | "REFUND";
  status: "PENDING" | "PAID" | "CANCELLED";
};

export type PaidBooking = { totalVnd: number; payments: PaymentLine[] };

export type RentalMoney = {
  totalVnd: number;
  /** Everything received, minus refunds. */
  receivedVnd: number;
  /**
   * Still to pay for the rental; negative when more was paid than the price.
   * Null when a bike has no price yet (rentals imported from Notion).
   */
  dueVnd: number | null;
  hasPayments: boolean;
};

const paid = (p: PaymentLine) => p.status === "PAID";
/** Late fees and damage come on top of the price: they don't pay for the rental. */
const onTop = (p: PaymentLine) => p.purpose === "EXTRA" || p.purpose === "DAMAGE";
const sum = (lines: PaymentLine[]) => lines.reduce((total, p) => total + p.amountVnd, 0);

/** Money for a whole rental: one booking per bike, paid together or apart. */
export function rentalMoney(bookings: PaidBooking[]): RentalMoney {
  const lines = bookings.flatMap((b) => b.payments).filter(paid);
  const totalVnd = bookings.reduce((total, b) => total + b.totalVnd, 0);
  const priced = bookings.length > 0 && bookings.every((b) => b.totalVnd > 0);
  return {
    totalVnd,
    receivedVnd: sum(lines),
    dueVnd: priced ? totalVnd - sum(lines.filter((p) => !onTop(p))) : null,
    hasPayments: lines.length > 0,
  };
}

/**
 * Splits an amount in whole VND by weight, adding up to exactly the amount.
 * Equal parts when every weight is 0.
 */
export function splitVnd(amount: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const total = weights.reduce((a, b) => a + b, 0);
  const share = weights.map((w) =>
    total > 0 ? Math.floor((amount * w) / total) : Math.floor(amount / weights.length),
  );
  const rest = amount - share.reduce((a, b) => a + b, 0);
  // The few dong lost to rounding go to the biggest part, never to a zero one.
  const biggest = weights.indexOf(Math.max(...weights));
  share[biggest] += rest;
  return share;
}

/**
 * An amount in VND as staff type it: "1,500,000", "1.500.000" or "1500000".
 * Null if it isn't a plain amount. Below 1,000 it's surely dollars or a typo.
 */
export function parseVnd(text: string): number | null {
  const clean = text.trim().replace(/\s*(₫|đ|vnd)$/i, "");
  if (!/^\d+$/.test(clean) && !/^\d{1,3}([., ]\d{3})+$/.test(clean)) return null;
  const amount = Number(clean.replace(/[., ]/g, ""));
  return Number.isSafeInteger(amount) && amount >= 1000 && amount <= 1_000_000_000 ? amount : null;
}

export const VND_HINT = "Write the amount in VND, e.g. 1.500.000 (not in dollars).";
