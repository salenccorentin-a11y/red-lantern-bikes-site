import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bookingHref,
  GAME_BIKES,
  matchBikes,
  SOLO_ONLY,
  talkFirstMessage,
  type Answers,
  type BikeSlug,
} from "./bike-game";
import { BIKE_CONTENT, BIKE_FACTS, pageSlug } from "./bikes";

const ROUTES = ["saigon", "da-lat", "da-nang", "hanoi"] as const;
const RIDERS = ["never", "scooter", "gears", "regular"] as const;
const PEOPLE = ["solo", "two"] as const;
const BAGS = ["light", "big"] as const;

const ALL: Answers[] = ROUTES.flatMap((route) =>
  RIDERS.flatMap((rider) =>
    PEOPLE.flatMap((people) => BAGS.map((bags) => ({ route, rider, people, bags }))),
  ),
);
const MATCHED = ALL.flatMap((a) => (matchBikes(a) ?? []).map((slug) => ({ ...a, slug })));
const label = (a: object) => Object.values(a).join(" / ");

describe("choose your bike: matching", () => {
  it("covers all 64 combinations, 14 of them sent to the shop", () => {
    expect(ALL).toHaveLength(64);
    expect(ALL.filter((a) => matchBikes(a) === null)).toHaveLength(14);
  });

  it("sends first-time riders to the shop for any trip, or with a passenger", () => {
    for (const a of ALL) {
      const talkFirst = a.rider === "never" && (a.route !== "saigon" || a.people === "two");
      expect(matchBikes(a) === null, label(a)).toBe(talkFirst);
    }
  });

  it("never puts two people on the Wave Alpha, Vision or GD110", () => {
    for (const m of MATCHED.filter((m) => m.people === "two"))
      expect(SOLO_ONLY, label(m)).not.toContain(m.slug);
  });

  it("gives a clutch only to people who have ridden with gears", () => {
    for (const m of MATCHED.filter((m) => m.rider === "never" || m.rider === "scooter"))
      expect(BIKE_FACTS[m.slug].gearbox?.type, label(m)).not.toBe("manual");
  });

  it("keeps the bikes for experienced riders for regular riders", () => {
    const experienced: BikeSlug[] = [
      "suzuki-gsx-r150",
      "honda-cb150x",
      "honda-crf150",
      "yamaha-wr155r",
      "kawasaki-versys-x300",
    ];
    for (const m of MATCHED.filter((m) => experienced.includes(m.slug)))
      expect(m.rider, label(m)).toBe("regular");
  });

  it("offers two different bikes, and every model at least once", () => {
    for (const a of ALL) {
      const pick = matchBikes(a);
      if (pick) expect(pick[0], label(a)).not.toBe(pick[1]);
    }
    expect(new Set(MATCHED.map((m) => m.slug))).toEqual(new Set(Object.keys(GAME_BIKES)));
  });
});

describe("choose your bike: links", () => {
  it("only suggests bikes the site rents, each with a photo", () => {
    const rented = new Set(Object.keys(BIKE_FACTS));
    for (const slug of Object.keys(GAME_BIKES)) {
      expect(rented, slug).toContain(slug);
      expect(BIKE_CONTENT[pageSlug(slug)], slug).toBeDefined();
      expect(existsSync(`public/bikes/${slug}.webp`), slug).toBe(true);
    }
    // A model added to or taken off the site has to be added or removed here too.
    expect(rented.size).toBe(Object.keys(GAME_BIKES).length);
  });

  it("fills in the bike and the drop-off on the booking page", () => {
    expect(bookingHref("honda-xr150", "hanoi")).toBe("/book?model=honda-xr150&dropoff=HANOI");
    expect(bookingHref("honda-xr150", "da-nang")).toBe("/book?model=honda-xr150&dropoff=DA_NANG");
    expect(bookingHref("honda-xr150", "da-lat")).toBe("/book?model=honda-xr150");
    expect(bookingHref("honda-xr150", "saigon")).toBe("/book?model=honda-xr150");
  });

  it("writes the first WhatsApp message from the answers", () => {
    expect(talkFirstMessage({ route: "hanoi", rider: "never", people: "two", bags: "big" })).toBe(
      "Hi! I've never ridden a motorbike and I'd like to ride one way to Hanoi with a passenger. What do you suggest?",
    );
  });
});
