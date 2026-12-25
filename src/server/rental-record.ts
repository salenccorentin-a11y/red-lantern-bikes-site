// The rental record on a booking: what the customer pays (rental, insurance,
// transfer), the security deposit, and the notes. One record per bike.
//
// The amounts are the booking's own prices, so there is one set of figures:
// changing one here changes the price everywhere (customer page, emails,
// profit). Checking the bike out means it's all paid (src/lib/rental-money.ts).

import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { formatVnd } from "@/lib/money";
import { rentalPrice } from "@/lib/pricing";
import { INSURANCE_SLUG, VND_HINT, parseVnd, rentalAmounts } from "@/lib/rental-money";

type Result = { ok: true } | { ok: false; error: string };

/** An amount as typed, and as it was when the form was opened. */
export type TypedAmount = { typed: string; was: string };

export type RecordInput = {
  /** Null when the form had no amounts (cancelled booking). */
  money: { rental: TypedAmount; insurance: TypedAmount; transfer: TypedAmount } | null;
  /** What the customer left, e.g. "300$" or "Passport". Never a passport number. */
  deposit: string;
  helmet: string;
  notes: string;
  problems: string;
};

const CLOSED: readonly string[] = ["CANCELLED", "EXPIRED"];

/**
 * The amount typed; "keep" when the form shows what it showed before, so
 * saving a note can't bring back an old price; null when it was emptied.
 */
function read(a: TypedAmount): number | null | "keep" | "bad" {
  const typed = a.typed.trim();
  if (typed === a.was.trim()) return "keep";
  if (!typed) return null;
  if (/^0+$/.test(typed)) return 0;
  return parseVnd(typed) ?? "bad";
}

export async function saveRentalRecord(
  db: PrismaClient,
  bookingId: string,
  input: RecordInput,
): Promise<Result> {
  const text = (v: string, max = 500) => v.trim().slice(0, max) || null;
  const data: Prisma.BookingUpdateInput = {
    depositNote: text(input.deposit),
    helmetNote: text(input.helmet),
    staffNote: text(input.notes, 2000),
    problemsNote: text(input.problems, 2000),
  };
  const amounts = input.money && {
    rental: read(input.money.rental),
    insurance: read(input.money.insurance),
    transfer: read(input.money.transfer),
  };
  for (const [name, value] of Object.entries(amounts ?? {})) {
    if (value === "bad") {
      return { ok: false, error: `${name[0].toUpperCase()}${name.slice(1)}: ${VND_HINT}` };
    }
  }

  return db.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({
      where: { id: bookingId },
      include: {
        bikeModel: true,
        addOns: { include: { addOn: { select: { slug: true } } }, orderBy: { id: "asc" } },
      },
    });
    if (!b) return { ok: false as const, error: "Booking not found." };
    const changed = amounts && Object.values(amounts).some((v) => v !== "keep");
    if (!changed || CLOSED.includes(b.status)) {
      await tx.booking.update({ where: { id: b.id }, data });
      return { ok: true as const };
    }

    const now = rentalAmounts(b);
    const { rental, insurance, transfer } = amounts as Record<string, number | null | "keep">;
    const insuranceVnd = insurance === "keep" ? now.insuranceVnd : (insurance ?? 0);
    const oneWayFeeVnd = transfer === "keep" ? b.oneWayFeeVnd : (transfer ?? 0);
    // Helmets and the like are typed as part of the rental.
    const extrasVnd = b.addOnsVnd - now.insuranceVnd;
    let rentalVnd = b.rentalVnd;
    let priceAgreed = b.priceAgreed;
    if (rental === null) {
      // Emptied: the usual price again. An imported rental has none.
      rentalVnd = b.source === "IMPORT" ? 0 : rentalPrice(b.bikeModel, b.days).rentalVnd;
      priceAgreed = false;
    } else if (rental !== "keep") {
      if (rental < extrasVnd) {
        return {
          ok: false as const,
          error: `The rental amount includes the extras, which are already ${formatVnd(extrasVnd)}.`,
        };
      }
      rentalVnd = rental - extrasVnd;
      priceAgreed = true;
    }

    if (insuranceVnd !== now.insuranceVnd) {
      const [line, ...others] = b.addOns.filter((a) => a.addOn.slug === INSURANCE_SLUG);
      if (others.length > 0 || insuranceVnd === 0) {
        const gone = insuranceVnd === 0 ? [line, ...others] : others;
        await tx.bookingAddOn.deleteMany({ where: { id: { in: gone.map((a) => a.id) } } });
      }
      if (insuranceVnd > 0 && line) {
        await tx.bookingAddOn.update({ where: { id: line.id }, data: { totalVnd: insuranceVnd } });
      } else if (insuranceVnd > 0) {
        const extra = await tx.addOn.findUnique({
          where: { slug: INSURANCE_SLUG },
          include: { modelPrices: { where: { bikeModelId: b.bikeModelId } } },
        });
        if (!extra) return { ok: false as const, error: "There's no insurance extra in Settings." };
        await tx.bookingAddOn.create({
          data: {
            bookingId: b.id,
            addOnId: extra.id,
            name: extra.name,
            pricing: extra.pricing,
            unitPrice: extra.modelPrices[0]?.price ?? extra.price,
            quantity: 1,
            totalVnd: insuranceVnd,
          },
        });
      }
    }

    const addOnsVnd = extrasVnd + insuranceVnd;
    const totalVnd = rentalVnd + oneWayFeeVnd + addOnsVnd;
    const depositVnd = Math.min(b.depositVnd, totalVnd);
    await tx.booking.update({
      where: { id: b.id },
      data: {
        ...data,
        priceAgreed,
        rentalVnd,
        oneWayFeeVnd,
        addOnsVnd,
        totalVnd,
        depositVnd,
        balanceVnd: totalVnd - depositVnd,
      },
    });
    return { ok: true as const };
  });
}
