// Bike models for the public pages: prices, one-way fees and how many bikes
// of each model are in the fleet.

import { SHARED_PAGES, pageSlug } from "@/content/bikes";
import type { PrismaClient } from "@/generated/prisma/client";
import { studioPhoto } from "./bike-photo";

export async function listModels(db: PrismaClient) {
  const models = await db.bikeModel.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    include: {
      routeFees: { include: { route: true } },
      // The fleet size customers see: own bikes only, not the partner bike.
      _count: { select: { bikes: { where: { status: "ACTIVE", partner: false } } } },
    },
  });
  return models.map((m) => ({
    slug: m.slug,
    name: m.name,
    kind: m.kind,
    dailyRate: m.dailyRate,
    weeklyRate: m.weeklyRate,
    threeWeekRate: m.threeWeekRate,
    monthlyRate: m.monthlyRate,
    fortyFiveDayRate: m.fortyFiveDayRate,
    // Text entered in staff settings, for models added there.
    summary: m.summary,
    description: m.description,
    licence: m.licence,
    image: studioPhoto(m.slug),
    units: m._count.bikes,
    oneWayFees: m.routeFees
      .filter((f) => f.route.fromCity === "SAIGON" && f.route.bookableOnline && f.route.active)
      .map((f) => ({ toCity: f.route.toCity, fee: f.fee, minDays: f.route.minDays })),
  }));
}

export type PublicModel = Awaited<ReturnType<typeof listModels>>[number];

/**
 * One card per bike page: the models of a shared page (NVX125 and NVX155)
 * become one card with the page's name ("Yamaha NVX125/155") and the first
 * model's photo and price, counting the bikes of both.
 */
export function onePerPage(models: PublicModel[]): PublicModel[] {
  return models.flatMap((m) => {
    const page = pageSlug(m.slug);
    // Shown on another model's card, unless that model is off sale.
    if (page !== m.slug) return models.some((o) => o.slug === page) ? [] : [m];
    const shared = SHARED_PAGES[m.slug];
    const group = shared ? models.filter((o) => shared.slugs.includes(o.slug)) : [];
    if (!shared || group.length < 2) return [m];
    return [{ ...m, name: shared.name, units: group.reduce((n, o) => n + o.units, 0) }];
  });
}
