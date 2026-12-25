// The pick-up and return checklist on a booking. Everything is optional: a
// busy counter can still check a bike out with one tap and fill it in later.
// No fuel level: the shop doesn't check it (owner, 21 October 2026). Never a
// passport number or photo: "Passport" is enough.

import type { PrismaClient } from "@/generated/prisma/client";

const MAX_KM = 2_000_000;
const MAX_HELMETS = 10;

type Result = { ok: true } | { ok: false; error: string };

/** A whole number from a form; undefined when it isn't one. Empty is null. */
function wholeNumber(text: string, max: number): number | null | undefined {
  const clean = text.trim().replace(/[\s,.]/g, "");
  if (!clean) return null;
  const n = Number(clean);
  return /^\d+$/.test(clean) && n <= max ? n : undefined;
}

export type PickupInput = {
  odometer: string;
  helmets: string;
  /** What the customer left, e.g. "300$" or "Passport". */
  deposit: string;
  workshopSent: boolean;
};

export type ReturnInput = { odometer: string; helmets: string; depositReturned: boolean };

export async function savePickup(
  db: PrismaClient,
  id: string,
  input: PickupInput,
  now: Date = new Date(),
): Promise<Result> {
  const booking = await db.booking.findUnique({ where: { id } });
  if (!booking) return { ok: false, error: "Booking not found." };
  const km = wholeNumber(input.odometer, MAX_KM);
  if (km === undefined) return { ok: false, error: "Write the km as a whole number, e.g. 24500." };
  if (km !== null && booking.odometerInKm !== null && km > booking.odometerInKm) {
    return { ok: false, error: "The km at pick-up can't be more than at the return." };
  }
  const helmets = wholeNumber(input.helmets, MAX_HELMETS);
  if (helmets === undefined) return { ok: false, error: "Check the number of helmets." };
  await db.booking.update({
    where: { id },
    data: {
      odometerOutKm: km,
      helmetsOut: helmets,
      depositNote: input.deposit.trim().slice(0, 500) || null,
      workshopSentAt: input.workshopSent ? (booking.workshopSentAt ?? now) : null,
    },
  });
  return { ok: true };
}

export async function saveReturn(
  db: PrismaClient,
  id: string,
  input: ReturnInput,
  now: Date = new Date(),
): Promise<Result> {
  const booking = await db.booking.findUnique({ where: { id } });
  if (!booking) return { ok: false, error: "Booking not found." };
  const km = wholeNumber(input.odometer, MAX_KM);
  if (km === undefined) return { ok: false, error: "Write the km as a whole number, e.g. 25800." };
  if (km !== null && booking.odometerOutKm !== null && km < booking.odometerOutKm) {
    return {
      ok: false,
      error: `The bike left with ${booking.odometerOutKm.toLocaleString("en-US")} km: the return can't be less.`,
    };
  }
  const helmets = wholeNumber(input.helmets, MAX_HELMETS);
  if (helmets === undefined) return { ok: false, error: "Check the number of helmets." };
  await db.booking.update({
    where: { id },
    data: {
      odometerInKm: km,
      helmetsBack: helmets,
      depositReturnedAt: input.depositReturned ? (booking.depositReturnedAt ?? now) : null,
    },
  });
  return { ok: true };
}
