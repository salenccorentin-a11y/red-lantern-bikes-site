// The money of a rental, in the parts the shop records: rental, insurance and
// transfer (the one-way fee). Pure.
//
// The amounts are the booking's own. A bike that has gone out is paid in full
// (owner, 25 December 2026), so there are no separate payments to record. The
// security deposit isn't here: it goes back to the customer (depositNote).

/** The extra that is recorded on its own line. */
export const INSURANCE_SLUG = "insurance";

export type PricedBooking = {
  status: string;
  oneWayFeeVnd: number;
  totalVnd: number;
  addOns: { totalVnd: number; addOn: { slug: string } }[];
};

export type RentalAmounts = {
  /** The bike and any extra that isn't insurance (helmets…). */
  rentalVnd: number;
  insuranceVnd: number;
  /** Passed on for the train back: no profit on it. */
  transferVnd: number;
  totalVnd: number;
};

export function rentalAmounts(b: Omit<PricedBooking, "status">): RentalAmounts {
  const insuranceVnd = b.addOns
    .filter((a) => a.addOn.slug === INSURANCE_SLUG)
    .reduce((sum, a) => sum + a.totalVnd, 0);
  return {
    rentalVnd: b.totalVnd - insuranceVnd - b.oneWayFeeVnd,
    insuranceVnd,
    transferVnd: b.oneWayFeeVnd,
    totalVnd: b.totalVnd,
  };
}

/** Checked out (or already back) means the shop has the full payment. */
export function isPaid(b: { status: string }): boolean {
  return b.status === "CHECKED_OUT" || b.status === "COMPLETED";
}

/** A whole rental: one booking per bike, added up. */
export function rentalMoney(bookings: PricedBooking[]): RentalAmounts & { paid: boolean } {
  const parts = bookings.map(rentalAmounts);
  const sum = (of: (a: RentalAmounts) => number) => parts.reduce((t, a) => t + of(a), 0);
  return {
    rentalVnd: sum((a) => a.rentalVnd),
    insuranceVnd: sum((a) => a.insuranceVnd),
    transferVnd: sum((a) => a.transferVnd),
    totalVnd: sum((a) => a.totalVnd),
    paid: bookings.length > 0 && bookings.every(isPaid),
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
