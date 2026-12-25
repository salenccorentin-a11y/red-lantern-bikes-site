// "Choose your bike" (/choose-your-bike): four questions, with the bikes that
// don't fit riding away after each one, a short 8-bit ride, then the bikes that
// are left, side by side. The matching below was checked by the owner
// on 2026-12-23. Change a bike here and the tests next to this file check that
// nobody is offered a bike that doesn't fit.

import type { City } from "@/generated/prisma/enums";

/** Every model in the fleet the game can suggest, with its page and photo. */
export const GAME_BIKES = {
  "wave-alpha-110": "Honda Wave Alpha",
  "honda-vision-110cc": "Honda Vision",
  "suzuki-gd110": "Suzuki GD110",
  "honda-cb125": "Honda CB125",
  "yamaha-nvx125": "Yamaha NVX125",
  "yamaha-nvx155": "Yamaha NVX155",
  "honda-winner-x-150": "Honda Winner X",
  "suzuki-gsx-r150": "Suzuki GSX-R150",
  "honda-xr150": "Honda XR150",
  "honda-cb150x": "Honda CB150X",
  "honda-crf150": "Honda CRF150",
  "yamaha-wr155r": "Yamaha WR155R",
  "kawasaki-versys-x300": "Kawasaki Versys X300",
} as const;

export type BikeSlug = keyof typeof GAME_BIKES;

export type RouteId = "saigon" | "da-lat" | "da-nang" | "hanoi" | "enduro";
export type RiderId = "never" | "scooter" | "gears" | "regular";
export type PeopleId = "solo" | "two";
export type BagsId = "light" | "big";

export type Answers = { route: RouteId; rider: RiderId; people: PeopleId; bags: BagsId };

const ROUTES: readonly RouteId[] = ["saigon", "da-lat", "da-nang", "hanoi", "enduro"];
const RIDERS: readonly RiderId[] = ["never", "scooter", "gears", "regular"];
const PEOPLE: readonly PeopleId[] = ["solo", "two"];
const BAGS: readonly BagsId[] = ["light", "big"];

/** Where the rental ends: only the one-way trips have their own drop-off. */
export const DROPOFF: Record<RouteId, City | null> = {
  saigon: null,
  "da-lat": null,
  "da-nang": "DA_NANG",
  hanoi: "HANOI",
  enduro: null,
};

/** These three carry one person only (owner, 2026-12-23). */
export const SOLO_ONLY: readonly BikeSlug[] = [
  "wave-alpha-110",
  "honda-vision-110cc",
  "suzuki-gd110",
];

const WAVE = "wave-alpha-110";
const VISION = "honda-vision-110cc";
const GD110 = "suzuki-gd110";
const CB125 = "honda-cb125";
const NVX125 = "yamaha-nvx125";
const NVX155 = "yamaha-nvx155";
const WINNER = "honda-winner-x-150";
const GSXR = "suzuki-gsx-r150";
const XR150 = "honda-xr150";
const CB150X = "honda-cb150x";
const CRF150 = "honda-crf150";
const WR155R = "yamaha-wr155r";
const VERSYS = "kawasaki-versys-x300";

/** The bikes that fit, best match first: three, or two when only two do. */
export type Picks = readonly [BikeSlug, BikeSlug, BikeSlug] | readonly [BikeSlug, BikeSlug];

/** null: no bike suggested, the rider talks to the shop first. */
type Row = Record<RouteId, Picks | null>;

const row = (
  saigon: Picks | null,
  daLat: Picks | null,
  daNang: Picks | null,
  hanoi: Picks | null,
  enduro: Picks | null,
): Row => ({ saigon, "da-lat": daLat, "da-nang": daNang, hanoi, enduro });

const TALK_FIRST = row(null, null, null, null, null);

/** The only two automatics that carry two people, so there is no third bike. */
const TWO_ON_AUTOMATIC: Picks = [NVX155, NVX125];

// The enduro bikes (owner, 2026-12-23): XR150, CRF150 and WR155R. All three
// have a clutch, so people who have never used gears talk to the shop first.
const MATCHES: Record<RiderId, Record<PeopleId, Record<BagsId, Row>>> = {
  never: {
    solo: {
      light: row([WAVE, VISION, NVX125], null, null, null, null),
      big: row([WAVE, VISION, NVX125], null, null, null, null),
    },
    two: { light: TALK_FIRST, big: TALK_FIRST },
  },
  scooter: {
    solo: {
      light: row(
        [VISION, NVX125, WAVE],
        [NVX125, WAVE, NVX155],
        [WAVE, NVX125, NVX155],
        [WAVE, NVX125, NVX155],
        null,
      ),
      big: row(
        [NVX125, VISION, NVX155],
        [NVX155, WAVE, NVX125],
        [NVX155, WAVE, NVX125],
        [NVX155, WAVE, NVX125],
        null,
      ),
    },
    two: {
      light: row([NVX125, NVX155], TWO_ON_AUTOMATIC, TWO_ON_AUTOMATIC, TWO_ON_AUTOMATIC, null),
      big: row(TWO_ON_AUTOMATIC, TWO_ON_AUTOMATIC, TWO_ON_AUTOMATIC, TWO_ON_AUTOMATIC, null),
    },
  },
  gears: {
    solo: {
      light: row(
        [GD110, CB125, WINNER],
        [WINNER, XR150, CB125],
        [WINNER, XR150, CB125],
        [XR150, WAVE, WINNER],
        [XR150, CRF150, WR155R],
      ),
      big: row(
        [CB125, XR150, WINNER],
        [XR150, WINNER, CB125],
        [XR150, WINNER, CB125],
        [XR150, CB125, WINNER],
        [XR150, CRF150, WR155R],
      ),
    },
    two: {
      light: row(
        [WINNER, CB125, XR150],
        [XR150, WINNER, NVX155],
        [XR150, WINNER, NVX155],
        [XR150, WINNER, NVX155],
        [XR150, CRF150, WR155R],
      ),
      big: row(
        [WINNER, XR150, NVX155],
        [XR150, WINNER, NVX155],
        [XR150, WINNER, NVX155],
        [XR150, WINNER, NVX155],
        [XR150, CRF150, WR155R],
      ),
    },
  },
  regular: {
    solo: {
      light: row(
        [GSXR, CRF150, WINNER],
        [GSXR, WR155R, CB150X],
        [CB150X, XR150, GSXR],
        [XR150, CB150X, VERSYS],
        [CRF150, WR155R, XR150],
      ),
      big: row(
        [CB150X, XR150, VERSYS],
        [CB150X, XR150, VERSYS],
        [CB150X, XR150, VERSYS],
        [VERSYS, CB150X, XR150],
        [XR150, CRF150, WR155R],
      ),
    },
    two: {
      light: row(
        [CB150X, XR150, WINNER],
        [CB150X, XR150, VERSYS],
        [VERSYS, CB150X, XR150],
        [VERSYS, CB150X, XR150],
        [XR150, CRF150, WR155R],
      ),
      big: row(
        [CB150X, VERSYS, XR150],
        [VERSYS, CB150X, XR150],
        [VERSYS, CB150X, XR150],
        [VERSYS, CB150X, XR150],
        [XR150, CRF150, WR155R],
      ),
    },
  },
};

export function matchBikes({ route, rider, people, bags }: Answers): Picks | null {
  return MATCHES[rider][people][bags][route];
}

const ALL_BIKES = Object.keys(GAME_BIKES) as BikeSlug[];

/**
 * The bikes that can still come out as a match after the answers so far, in the
 * order they are parked. All of them before the first answer; none when every
 * way on ends with "talk to us".
 */
export function bikesLeft(answers: Partial<Answers>): BikeSlug[] {
  if (Object.values(answers).every((a) => !a)) return ALL_BIKES;
  const fits = new Set<BikeSlug>();
  for (const rider of answers.rider ? [answers.rider] : RIDERS)
    for (const people of answers.people ? [answers.people] : PEOPLE)
      for (const bags of answers.bags ? [answers.bags] : BAGS)
        for (const route of answers.route ? [answers.route] : ROUTES)
          for (const slug of MATCHES[rider][people][bags][route] ?? []) fits.add(slug);
  return ALL_BIKES.filter((slug) => fits.has(slug));
}

/** The booking page with the bike and the drop-off already chosen. */
export function bookingHref(slug: BikeSlug, route: RouteId): string {
  const dropoff = DROPOFF[route];
  return `/book?model=${slug}${dropoff ? `&dropoff=${dropoff}` : ""}`;
}

/** The game can end here before the passenger and the bags are asked about. */
export type TalkFirstAnswers = Pick<Answers, "route" | "rider"> & Partial<Answers>;

/** First WhatsApp message for riders the game sends to the shop. */
export function talkFirstMessage({ route, rider, people }: TalkFirstAnswers): string {
  const trip = {
    saigon: "ride around Saigon",
    "da-lat": "ride to Da Lat and back",
    "da-nang": "ride one way to Da Nang",
    hanoi: "ride one way to Hanoi",
    enduro: "go enduro riding",
  }[route];
  const start = {
    never: "I've never ridden a motorbike and ",
    scooter: "I've only ridden scooters and ",
    gears: "",
    regular: "",
  }[rider];
  return `Hi! ${start}I'd like to ${trip}${people === "two" ? " with a passenger" : ""}. What do you suggest?`;
}
