// The order of the bikes, the same on every page: the ones without a clutch
// first, then the ones with, cheapest first in both groups. Worked out from a
// model's type and price, so a new model goes to the right place by itself.
// The groups only say whether there is a clutch, never that a bike is harder
// to ride (owner, 22 November 2026: every bike is easy).

/** Scooters and semi-automatics, by the type set in the staff settings (in English). */
export function hasNoClutch(kind: string): boolean {
  return /auto|scooter/i.test(kind);
}

export function inBikeOrder<M extends { kind: string; dailyRate: number }>(models: M[]): M[] {
  const group = (m: M) => (hasNoClutch(m.kind) ? 0 : 1);
  return [...models].sort((a, b) => group(a) - group(b) || a.dailyRate - b.dailyRate);
}
