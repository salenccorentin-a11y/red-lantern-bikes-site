import { describe, expect, it } from "vitest";
import { pageSlug } from "@/content/bikes";
import { onePerPage, type PublicModel } from "./fleet";

const model = (slug: string, name: string, dailyRate: number, units = 1): PublicModel => ({
  slug,
  name,
  kind: "Automatic scooter",
  dailyRate,
  weeklyRate: dailyRate,
  threeWeekRate: null,
  monthlyRate: dailyRate,
  fortyFiveDayRate: null,
  summary: null,
  description: null,
  licence: null,
  image: `/bikes/${slug}.webp`,
  units,
  oneWayFees: [],
});

const nvx125 = model("yamaha-nvx125", "Yamaha NVX125", 300_000);
const nvx155 = model("yamaha-nvx155", "Yamaha NVX155", 360_000);
const winner = model("honda-winner-x-150", "Honda Winner X 150", 360_000, 3);

describe("pageSlug", () => {
  it("sends the NVX155 to the NVX125/155 page and leaves the others alone", () => {
    expect(pageSlug("yamaha-nvx155")).toBe("yamaha-nvx125");
    expect(pageSlug("yamaha-nvx125")).toBe("yamaha-nvx125");
    expect(pageSlug("honda-xr150")).toBe("honda-xr150");
  });
});

describe("onePerPage", () => {
  it("makes the NVX125 and NVX155 one card, priced from the 125", () => {
    const cards = onePerPage([nvx125, winner, nvx155]);
    expect(cards.map((c) => c.slug)).toEqual(["yamaha-nvx125", "honda-winner-x-150"]);
    expect(cards[0]).toMatchObject({ name: "Yamaha NVX125/155", dailyRate: 300_000, units: 2 });
    expect(cards[1]).toBe(winner);
  });

  it("keeps a model's own card when the other one is off sale", () => {
    expect(onePerPage([nvx125, winner])).toEqual([nvx125, winner]);
    expect(onePerPage([winner, nvx155])).toEqual([winner, nvx155]);
  });
});
