// Profit per bike for a period: what its rentals brought in, minus what its
// repairs and incidents cost. Owners only.
//
// A rental counts in the period it started, once the bike has gone out. With
// payments recorded, its revenue is the money received; without any, it's the
// booked price, shown apart as "not confirmed". Several bikes paid together
// share the money by price. Deposits kept from cancelled bookings count too.
// Damage payments don't: the repair log's "charged to customer" has them.

import type { PrismaClient } from "@/generated/prisma/client";
import { groupRentals } from "@/lib/rental-group";
import { splitVnd } from "@/lib/rental-money";
import { netCost } from "@/server/incidents";

export type BikeProfit = {
  bikeId: string;
  plate: string;
  modelName: string;
  status: string;
  rentals: number;
  rentalDays: number;
  /** Payments recorded. */
  receivedVnd: number;
  /** Booked price of rentals with no payment recorded. */
  unconfirmedVnd: number;
  /** The two together. */
  revenueVnd: number;
  costVnd: number;
  profitVnd: number;
};

export type ProfitReport = {
  bikes: BikeProfit[];
  /** Rentals with no payment and no price: they count as 0. */
  unpriced: { id: string; customerName: string; startDate: Date }[];
  /** Money from rentals with no bike on record (old Notion ones). */
  withoutBikeVnd: number;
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
        status: { in: ["CONFIRMED", "CHECKED_OUT", "COMPLETED", "CANCELLED"] },
        startDate: { gte: from, lte: to },
      },
      select: {
        id: true,
        status: true,
        bikeId: true,
        notionUrl: true,
        customerId: true,
        customerName: true,
        startDate: true,
        endDate: true,
        totalVnd: true,
        days: true,
        payments: {
          where: { status: "PAID", purpose: { not: "DAMAGE" } },
          select: { amountVnd: true },
        },
      },
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
    }),
    db.bikeIncident.findMany({
      where: { occurredOn: { gte: from, lte: to } },
      select: { bikeId: true, partsVnd: true, labourVnd: true, otherVnd: true, recoveredVnd: true },
    }),
  ]);

  type Booking = (typeof bookings)[number];
  const earned: { booking: Booking; receivedVnd: number; unconfirmedVnd: number }[] = [];
  const unpriced: ProfitReport["unpriced"] = [];
  const wentOut = (b: Booking) => b.status === "CHECKED_OUT" || b.status === "COMPLETED";

  for (const group of groupRentals(bookings)) {
    const payments = group.flatMap((b) => b.payments);
    const out = group.filter(wentOut);
    const cancelled = group.filter((b) => b.status === "CANCELLED");
    // Not picked up yet: it counts once the bike goes out.
    const counted = out.length > 0 ? out : cancelled.length === group.length ? cancelled : [];
    if (payments.length > 0) {
      const received = payments.reduce((sum, p) => sum + p.amountVnd, 0);
      const parts = splitVnd(
        received,
        counted.map((b) => b.totalVnd),
      );
      counted.forEach((booking, i) =>
        earned.push({ booking, receivedVnd: parts[i], unconfirmedVnd: 0 }),
      );
    } else {
      for (const booking of out) {
        earned.push({ booking, receivedVnd: 0, unconfirmedVnd: booking.totalVnd });
        if (booking.totalVnd === 0) unpriced.push(booking);
      }
    }
  }

  const total = (of: (e: (typeof earned)[number]) => number, list: typeof earned) =>
    list.reduce((sum, e) => sum + of(e), 0);

  return {
    bikes: bikes.map((bike) => {
      const mine = earned.filter((e) => e.booking.bikeId === bike.id);
      const rented = mine.filter((e) => wentOut(e.booking));
      const receivedVnd = total((e) => e.receivedVnd, mine);
      const unconfirmedVnd = total((e) => e.unconfirmedVnd, mine);
      const costVnd = incidents
        .filter((i) => i.bikeId === bike.id)
        .reduce((sum, i) => sum + netCost(i), 0);
      return {
        bikeId: bike.id,
        plate: bike.plate,
        modelName: bike.model.name,
        status: bike.status,
        rentals: rented.length,
        rentalDays: rented.reduce((sum, e) => sum + e.booking.days, 0),
        receivedVnd,
        unconfirmedVnd,
        revenueVnd: receivedVnd + unconfirmedVnd,
        costVnd,
        profitVnd: receivedVnd + unconfirmedVnd - costVnd,
      };
    }),
    unpriced: unpriced.map(({ id, customerName, startDate }) => ({ id, customerName, startDate })),
    withoutBikeVnd: total(
      (e) => e.receivedVnd + e.unconfirmedVnd,
      earned.filter((e) => !e.booking.bikeId),
    ),
  };
}
