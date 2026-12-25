import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bikesLeft,
  bookingHref,
  GAME_BIKES,
  matchBikes,
  SOLO_ONLY,
  talkFirstMessage,
  type Answers,
  type BikeSlug,
} from "./bike-game";
import { BIKE_CONTENT, BIKE_FACTS, pageSlug } from "./bikes";

const ROUTES = ["saigon", "da-lat", "da-nang", "hanoi", "enduro"] as const;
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
  it("covers all 80 combinations, 22 of them sent to the shop", () => {
    expect(ALL).toHaveLength(80);
    expect(ALL.filter((a) => matchBikes(a) === null)).toHaveLength(22);
  });

  it("sends first-time riders to the shop for any trip, or with a passenger, and scooter riders for enduro", () => {
    for (const a of ALL) {
      const talkFirst =
        (a.rider === "never" && (a.route !== "saigon" || a.people === "two")) ||
        (a.rider === "scooter" && a.route === "enduro");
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

  it("offers the XR150, CRF150 and WR155R for enduro, and nothing else", () => {
    for (const a of ALL.filter((a) => a.route === "enduro")) {
      const picks = matchBikes(a);
      if (picks)
        expect([...picks].sort(), label(a)).toEqual([
          "honda-crf150",
          "honda-xr150",
          "yamaha-wr155r",
        ]);
    }
  });

  it("keeps the bikes for experienced riders for regular riders, enduro aside", () => {
    const experienced: BikeSlug[] = [
      "suzuki-gsx-r150",
      "honda-cb150x",
      "honda-crf150",
      "yamaha-wr155r",
      "kawasaki-versys-x300",
    ];
    for (const m of MATCHED.filter((m) => m.route !== "enduro" && experienced.includes(m.slug)))
      expect(m.rider, label(m)).toBe("regular");
  });

  it("offers three different bikes, or the only two automatics for two people", () => {
    for (const a of ALL) {
      const picks = matchBikes(a);
      if (!picks) continue;
      const automaticForTwo = a.rider === "scooter" && a.people === "two";
      expect(new Set(picks).size, label(a)).toBe(automaticForTwo ? 2 : 3);
      expect(picks, label(a)).toHaveLength(automaticForTwo ? 2 : 3);
    }
  });

  it("offers every model at least once", () => {
    expect(new Set(MATCHED.map((m) => m.slug))).toEqual(new Set(Object.keys(GAME_BIKES)));
  });
});

describe("choose your bike: bikes still in", () => {
  it("starts with every bike", () => {
    expect(bikesLeft({})).toHaveLength(Object.keys(GAME_BIKES).length);
  });

  it("ends with exactly the bikes in the result", () => {
    for (const a of ALL)
      expect([...bikesLeft(a)].sort(), label(a)).toEqual([...(matchBikes(a) ?? [])].sort());
  });

  it("never brings a bike back after another answer", () => {
    for (const { route, rider, people, bags } of ALL) {
      const steps = [
        {},
        { route },
        { route, rider },
        { route, rider, people },
        { route, rider, people, bags },
      ].map(bikesLeft);
      steps.slice(1).forEach((left, i) => {
        for (const slug of left) expect(steps[i]).toContain(slug);
      });
    }
  });

  it("goes from 13 to 8, 5 and 3 bikes for two people to Hanoi", () => {
    expect(bikesLeft({ route: "hanoi" })).toHaveLength(8);
    expect(bikesLeft({ route: "hanoi", rider: "gears" })).toHaveLength(5);
    expect(bikesLeft({ route: "hanoi", rider: "gears", people: "two" })).toHaveLength(3);
  });

  it("has none left as soon as the rider should talk to the shop", () => {
    expect(bikesLeft({ route: "hanoi", rider: "never" })).toEqual([]);
    expect(bikesLeft({ route: "enduro", rider: "scooter" })).toEqual([]);
    expect(bikesLeft({ route: "saigon", rider: "never", people: "two" })).toEqual([]);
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
    expect(bookingHref("honda-xr150", "enduro")).toBe("/book?model=honda-xr150");
  });

  it("writes the first WhatsApp message from the answers", () => {
    expect(talkFirstMessage({ route: "hanoi", rider: "never", people: "two", bags: "big" })).toBe(
      "Hi! I've never ridden a motorbike and I'd like to ride one way to Hanoi with a passenger. What do you suggest?",
    );
    expect(
      talkFirstMessage({ route: "enduro", rider: "scooter", people: "solo", bags: "light" }),
    ).toBe("Hi! I've only ridden scooters and I'd like to go enduro riding. What do you suggest?");
  });
});
