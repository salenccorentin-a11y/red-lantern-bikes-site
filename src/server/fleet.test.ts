import { describe, expect, it } from "vitest";
import { BIKE_CONTENT, OTHER_BIKES, pageSlug } from "@/content/bikes";
import { bikeHref } from "@/i18n/bike-href";
import { onePerPage, otherBikes, type PublicModel } from "./fleet";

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

describe("bikeHref", () => {
  it("opens the shared page on the NVX155, in the visitor's language", () => {
    expect(bikeHref("en", "yamaha-nvx155")).toBe("/bikes/yamaha-nvx125#yamaha-nvx155");
    expect(bikeHref("fr", "yamaha-nvx155")).toBe("/fr/bikes/yamaha-nvx125#yamaha-nvx155");
    expect(bikeHref("en", "yamaha-nvx125")).toBe("/bikes/yamaha-nvx125");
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

describe("otherBikes", () => {
  const xr150 = model("honda-xr150", "Honda XR150", 420_000);
  const wave = model("wave-alpha-110", "Honda Wave Alpha 110cc", 240_000);
  const crf150 = model("honda-crf150", "Honda CRF150", 650_000);
  const added = model("honda-new", "Honda New", 410_000);

  it("has three different other bikes for every bike page", () => {
    for (const slug of Object.keys(BIKE_CONTENT).filter((s) => s !== "suzuki-en125")) {
      const others = OTHER_BIKES[slug];
      expect(others, slug).toHaveLength(3);
      expect(new Set(others).size, slug).toBe(3);
      expect(others, slug).not.toContain(slug);
      for (const other of others) {
        expect(BIKE_CONTENT[other], other).toBeDefined();
        expect(pageSlug(other)).toBe(other);
      }
    }
  });

  it("skips a picked bike that is off sale and fills up with the closest price", () => {
    const cards = [wave, winner, nvx125, xr150, crf150];
    expect(otherBikes(cards, "honda-xr150").map((m) => m.slug)).toEqual([
      "honda-crf150",
      "wave-alpha-110",
      "honda-winner-x-150",
    ]);
  });

  it("uses the closest prices for a bike added from the staff area", () => {
    const cards = [wave, winner, xr150, crf150, added];
    expect(otherBikes(cards, "honda-new").map((m) => m.slug)).toEqual([
      "honda-xr150",
      "honda-winner-x-150",
      "wave-alpha-110",
    ]);
  });
});
