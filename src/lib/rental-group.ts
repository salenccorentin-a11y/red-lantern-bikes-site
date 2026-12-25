// Bikes rented together have one booking each. They are one rental when they
// come from the same imported Notion row, or have the same customer and dates.

import { formatVnd } from "@/lib/money";

type Grouped = {
  id: string;
  notionUrl: string | null;
  customerId: string | null;
  startDate: Date;
  endDate: Date;
};

export function rentalKey(b: Grouped): string {
  return b.notionUrl ?? `${b.customerId ?? b.id}|${b.startDate.getTime()}|${b.endDate.getTime()}`;
}

export function groupRentals<B extends Grouped>(
  bookings: B[],
  key: (b: B) => string = rentalKey,
): B[][] {
  const groups = new Map<string, B[]>();
  for (const b of bookings) {
    const k = key(b);
    const group = groups.get(k);
    if (group) group.push(b);
    else groups.set(k, [b]);
  }
  return [...groups.values()];
}

/**
 * One note for a rental of several bikes: the text itself when every bike that
 * has one says the same, otherwise one line per bike, so nothing is hidden.
 */
export function mergeNotes(notes: { bike: string; text: string | null }[]): string | null {
  const filled = notes.filter((n): n is { bike: string; text: string } => !!n.text?.trim());
  if (filled.length === 0) return null;
  const same = new Set(filled.map((n) => n.text.trim())).size === 1;
  if (same) return filled[0].text.trim();
  return filled.map((n) => `${n.bike}: ${n.text.trim()}`).join("\n");
}

/**
 * A money column for a rental of several bikes: just the price, one line per
 * bike in the order of the bikes (owner, 25 December 2026). A bike with no
 * amount shows what was noted in words; the same words on every bike are about
 * the whole rental ("225$ x2"), so they show once.
 */
export function pricePerBike(bikes: { vnd?: number; note: string | null }[]): string | null {
  const lines = bikes.map((b) => (b.vnd ? formatVnd(b.vnd) : b.note?.trim() || null));
  const filled = lines.filter((l) => l !== null);
  if (filled.length === 0) return null;
  if (!bikes.some((b) => b.vnd) && new Set(filled).size === 1) return filled[0];
  return lines.map((l) => l ?? "–").join("\n");
}
