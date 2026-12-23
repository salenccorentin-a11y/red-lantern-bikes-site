// "Choose your bike" (/choose-your-bike): four questions, a short 8-bit ride,
// then two bikes from the fleet. The matching below was checked by the owner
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

export type RouteId = "saigon" | "da-lat" | "da-nang" | "hanoi";
export type RiderId = "never" | "scooter" | "gears" | "regular";
export type PeopleId = "solo" | "two";
export type BagsId = "light" | "big";

export type Answers = { route: RouteId; rider: RiderId; people: PeopleId; bags: BagsId };

/** Where the rental ends: only the one-way trips have their own drop-off. */
export const DROPOFF: Record<RouteId, City | null> = {
  saigon: null,
  "da-lat": null,
  "da-nang": "DA_NANG",
  hanoi: "HANOI",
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

/** The bike to take, and the one to take if it's gone on those dates. */
export type Pick = readonly [first: BikeSlug, second: BikeSlug];

/** null: no bike suggested, the rider talks to the shop first. */
type Row = Record<RouteId, Pick | null>;

const row = (
  saigon: Pick | null,
  daLat: Pick | null,
  daNang: Pick | null,
  hanoi: Pick | null,
): Row => ({ saigon, "da-lat": daLat, "da-nang": daNang, hanoi });

const TALK_FIRST = row(null, null, null, null);

const MATCHES: Record<RiderId, Record<PeopleId, Record<BagsId, Row>>> = {
  never: {
    solo: {
      light: row([WAVE, VISION], null, null, null),
      big: row([WAVE, VISION], null, null, null),
    },
    two: { light: TALK_FIRST, big: TALK_FIRST },
  },
  scooter: {
    solo: {
      light: row([VISION, NVX125], [NVX125, WAVE], [WAVE, NVX125], [WAVE, NVX125]),
      big: row([NVX125, VISION], [NVX155, WAVE], [NVX155, WAVE], [NVX155, WAVE]),
    },
    two: {
      light: row([NVX125, NVX155], [NVX155, NVX125], [NVX155, NVX125], [NVX155, NVX125]),
      big: row([NVX155, NVX125], [NVX155, NVX125], [NVX155, NVX125], [NVX155, NVX125]),
    },
  },
  gears: {
    solo: {
      light: row([GD110, CB125], [WINNER, XR150], [WINNER, XR150], [XR150, WAVE]),
      big: row([CB125, XR150], [XR150, WINNER], [XR150, WINNER], [XR150, CB125]),
    },
    two: {
      light: row([WINNER, CB125], [XR150, WINNER], [XR150, WINNER], [XR150, WINNER]),
      big: row([WINNER, XR150], [XR150, WINNER], [XR150, WINNER], [XR150, WINNER]),
    },
  },
  regular: {
    solo: {
      light: row([GSXR, CRF150], [GSXR, WR155R], [CB150X, XR150], [XR150, CB150X]),
      big: row([CB150X, XR150], [CB150X, XR150], [CB150X, XR150], [VERSYS, CB150X]),
    },
    two: {
      light: row([CB150X, XR150], [CB150X, XR150], [VERSYS, CB150X], [VERSYS, CB150X]),
      big: row([CB150X, VERSYS], [VERSYS, CB150X], [VERSYS, CB150X], [VERSYS, CB150X]),
    },
  },
};

export function matchBikes({ route, rider, people, bags }: Answers): Pick | null {
  return MATCHES[rider][people][bags][route];
}

/** The booking page with the bike and the drop-off already chosen. */
export function bookingHref(slug: BikeSlug, route: RouteId): string {
  const dropoff = DROPOFF[route];
  return `/book?model=${slug}${dropoff ? `&dropoff=${dropoff}` : ""}`;
}

/** First WhatsApp message for riders the game sends to the shop. */
export function talkFirstMessage({ route, rider, people }: Answers): string {
  const trip = {
    saigon: "ride around Saigon",
    "da-lat": "ride to Da Lat and back",
    "da-nang": "ride one way to Da Nang",
    hanoi: "ride one way to Hanoi",
  }[route];
  const start = rider === "never" ? "I've never ridden a motorbike and " : "";
  return `Hi! ${start}I'd like to ${trip}${people === "two" ? " with a passenger" : ""}. What do you suggest?`;
}
