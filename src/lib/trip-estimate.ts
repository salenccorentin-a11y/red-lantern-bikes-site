// The price of a trip from its length alone, for the booking card on a bike's
// page: the same calculator as a real booking (pricing.ts), before any dates
// are chosen. Extras are left for the booking page.

import { pricedTiers, rentalPrice, savingVsDaily, type RateCard } from "@/lib/pricing";

/** The card's day counter goes from 1 day to this many; longer trips are booked by dates. */
export const MAX_PLANNED_DAYS = 90;

export type OneWayOption = { fee: number; minDays: number };

export type TripEstimate = {
  days: number;
  /** Which of the bike's priced tiers applies: its place in pricedTiers(). */
  tierIndex: number;
  /** Price per day of that tier. */
  dailyRate: number;
  rentalVnd: number;
  oneWayFeeVnd: number;
  totalVnd: number;
  /** Compared with the same days at the daily price. */
  savingVnd: number;
  /** Set when a longer rental costs the same (the price cap), e.g. 21 for 20 days. */
  sameAsDays: number | null;
};

/** A whole number of days the card can show, at least `minDays`. */
export function clampDays(days: number, minDays = 1): number {
  return Math.min(MAX_PLANNED_DAYS, Math.max(minDays, 1, Math.round(days) || 1));
}

/** A trip length from the address (?days=14), or null if it isn't one. */
export function parsePlannedDays(value: string | null): number | null {
  if (!value || !/^\d{1,2}$/.test(value)) return null;
  const days = Number(value);
  return days >= 1 && days <= MAX_PLANNED_DAYS ? days : null;
}

/** `oneWay` is null for a Saigon round trip. A one-way trip is at least its minimum length. */
export function estimateTrip(
  rates: RateCard,
  wantedDays: number,
  oneWay: OneWayOption | null,
): TripEstimate {
  const days = clampDays(wantedDays, oneWay?.minDays);
  const { dailyRate, rentalVnd, cappedAt } = rentalPrice(rates, days);
  const oneWayFeeVnd = oneWay?.fee ?? 0;
  return {
    days,
    tierIndex: pricedTiers(rates).filter((tier) => days >= tier.fromDays).length - 1,
    dailyRate,
    rentalVnd,
    oneWayFeeVnd,
    totalVnd: rentalVnd + oneWayFeeVnd,
    savingVnd: savingVsDaily(rates, days),
    sameAsDays: cappedAt?.days ?? null,
  };
}
