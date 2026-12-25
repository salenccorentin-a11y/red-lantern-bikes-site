// Profit per bike for a period: what its rentals brought in, minus what its
// repairs and incidents cost. Owners only.
//
// A rental counts in the period it started, once the bike has gone out: from
// then on it's paid in full (owner, 25 December 2026). Rental and insurance
// count. The transfer doesn't (it pays for the train back), and neither does
// the security deposit (it goes back to the customer). Damage paid by a
// customer is in the repair log ("charged to customer").

import type { PrismaClient } from "@/generated/prisma/client";
import { rentalAmounts } from "@/lib/rental-money";
import { netCost } from "@/server/incidents";

export type BikeProfit = {
  bikeId: string;
  plate: string;
  modelName: string;
  status: string;
  rentals: number;
  rentalDays: number;
  /** The bike and extras like helmets. */
  rentalVnd: number;
  insuranceVnd: number;
  /** Rental and insurance together. */
  revenueVnd: number;
  costVnd: number;
  profitVnd: number;
};

export type ProfitReport = {
  bikes: BikeProfit[];
  /** Rentals with no rental amount: they count as 0. */
  unpriced: { id: string; customerName: string; startDate: Date }[];
  /** Money from rentals with no bike on record (old Notion ones). */
  withoutBikeVnd: number;
  /** Transfers collected in the period, left out of the profit. */
  transferVnd: number;
};

/** `from` and `to` are calendar days, both included. */
export async function profitReport(db: PrismaClient, from: Date, to: Date): Promise<ProfitReport> {
  const [bikes, bookings, incidents] = await Promise.all([
    db.bike.findMany({
      include: { model: { select: { name: true, sortOrder: true } } },
      orderBy: [{ model: { sortOrder: "asc" } }, { plate: "asc" }],
    }),
    db.booking.findMany({
      where: {
        status: { in: ["CHECKED_OUT", "COMPLETED"] },
        startDate: { gte: from, lte: to },
      },
      select: {
        id: true,
        bikeId: true,
        customerName: true,
        startDate: true,
        days: true,
        oneWayFeeVnd: true,
        totalVnd: true,
        addOns: { select: { totalVnd: true, addOn: { select: { slug: true } } } },
      },
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
    }),
    db.bikeIncident.findMany({
      where: { occurredOn: { gte: from, lte: to } },
      select: { bikeId: true, partsVnd: true, labourVnd: true, otherVnd: true, recoveredVnd: true },
    }),
  ]);

  const rentals = bookings.map((b) => ({ ...b, ...rentalAmounts(b) }));
  type Rental = (typeof rentals)[number];
  const total = (list: Rental[], of: (r: Rental) => number) =>
    list.reduce((sum, r) => sum + of(r), 0);

  return {
    bikes: bikes.map((bike) => {
      const mine = rentals.filter((r) => r.bikeId === bike.id);
      const rentalVnd = total(mine, (r) => r.rentalVnd);
      const insuranceVnd = total(mine, (r) => r.insuranceVnd);
      const costVnd = incidents
        .filter((i) => i.bikeId === bike.id)
        .reduce((sum, i) => sum + netCost(i), 0);
      return {
        bikeId: bike.id,
        plate: bike.plate,
        modelName: bike.model.name,
        status: bike.status,
        rentals: mine.length,
        rentalDays: total(mine, (r) => r.days),
        rentalVnd,
        insuranceVnd,
        revenueVnd: rentalVnd + insuranceVnd,
        costVnd,
        profitVnd: rentalVnd + insuranceVnd - costVnd,
      };
    }),
    unpriced: rentals
      .filter((r) => r.rentalVnd === 0)
      .map(({ id, customerName, startDate }) => ({ id, customerName, startDate })),
    withoutBikeVnd: total(
      rentals.filter((r) => !r.bikeId),
      (r) => r.rentalVnd + r.insuranceVnd,
    ),
    transferVnd: total(rentals, (r) => r.transferVnd),
  };
}
