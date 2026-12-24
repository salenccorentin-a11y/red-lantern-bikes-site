// Several bikes in one booking request.

/** Most bikes one online request can have. Bigger groups write to the shop. */
export const MAX_BIKES_ONLINE = 6;

/** "2 × Honda XR150, Honda Wave Alpha 110cc": the same in every language. */
export function bikeList(names: string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, n]) => (n > 1 ? `${n} × ${name}` : name)).join(", ");
}

/** Stands for a bike not chosen yet in the booking page's address (?also=honda-xr150,-). */
export const NOT_CHOSEN = "-";

/** The bikes after the first in the address: one entry each, null if not chosen yet. */
export function parseAlso(value: string | null): (string | null)[] {
  if (!value) return [];
  return value
    .split(",")
    .slice(0, MAX_BIKES_ONLINE - 1)
    .map((slug) => (slug === NOT_CHOSEN ? null : slug));
}

/** In the shop's English: "both bikes", "all 3 bikes". */
export const allBikes = (count: number) => (count === 2 ? "both bikes" : `all ${count} bikes`);
