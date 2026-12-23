import type { BagsId, BikeSlug, PeopleId, RiderId } from "@/content/bike-game";
import { Pixels, type Colour } from "./pixels";

const INK = 0x0a1638;
const TYRE = 0x20242e;
const RIM = 0xb4c4d3;
const METAL = 0x8299ae;
const SEAT = 0x2a2f3c;
const SKIN = 0xe8b48c;
const JACKET = 0xffcc00;
const JACKET_SHADE = 0xd99a00;
const JEANS = 0x2f52c2;
const JEANS_SHADE = 0x1f3a94;
const SHOE = 0x3a2a22;
const FRIEND = 0x2bb3a3;
const FRIEND_SHADE = 0x1c8579;
const FRIEND_LEGS = 0x7a4b8f;
const BAG = 0xb5622d;
const BAG_SHADE = 0x7f3f1a;
const STRAP = 0xf0d9a0;
const VISOR = 0x9fd8f0;

type Shape = "scooter" | "underbone" | "classic" | "trail" | "adventure";
type Look = { shape: Shape; main: Colour; shade: Colour; accent: Colour; topBox?: boolean };

/** The colours of the bikes in the site's photos. */
const LOOKS: Record<BikeSlug, Look> = {
  "wave-alpha-110": { shape: "underbone", main: 0xe03a2a, shade: 0xa81f18, accent: 0xe6ebf0 },
  "honda-vision-110cc": { shape: "scooter", main: 0xf4f7fa, shade: 0xb9c6d2, accent: 0x5a6675 },
  "suzuki-gd110": { shape: "classic", main: 0x39404f, shade: 0x20242e, accent: 0xe6ebf0 },
  "honda-cb125": { shape: "classic", main: 0xd8322a, shade: 0x96191a, accent: 0x39404f },
  "yamaha-nvx125": { shape: "scooter", main: 0xd02a35, shade: 0x8c1420, accent: 0x2a2f3c },
  "yamaha-nvx155": { shape: "scooter", main: 0x4b5363, shade: 0x2e3442, accent: 0x20242e },
  "honda-winner-x-150": { shape: "underbone", main: 0xe0263c, shade: 0x9c1328, accent: 0x2f62d8 },
  "suzuki-gsx-r150": { shape: "classic", main: 0x39404f, shade: 0x20242e, accent: 0xd4ee2c },
  "honda-xr150": { shape: "trail", main: 0x39404f, shade: 0x20242e, accent: 0xf0641e },
  "honda-cb150x": { shape: "adventure", main: 0x39404f, shade: 0x20242e, accent: 0xc9d3dd },
  "honda-crf150": { shape: "trail", main: 0xe8392a, shade: 0xa81f18, accent: 0xf4f7fa },
  "yamaha-wr155r": { shape: "trail", main: 0x2a56d8, shade: 0x173591, accent: 0xf4f7fa },
  "kawasaki-versys-x300": {
    shape: "adventure",
    main: 0x39404f,
    shade: 0x20242e,
    accent: 0x59b93c,
    topBox: true,
  },
};

const HELMETS: Record<RiderId, [Colour, Colour]> = {
  never: [0x6cc46a, 0x3f8f45],
  scooter: [0xf4f7fa, 0xb9c6d2],
  gears: [0xf08a24, 0xb55a0e],
  regular: [0xde2e0c, 0xa01d06],
};

export const BIKE_SPRITE = { width: 64, height: 54, ground: 52 };

/** Bike, riders and bags, facing right. `turn` (0 or 1) spins the spokes. */
export function drawBike(
  slug: BikeSlug,
  rider: RiderId,
  people: PeopleId,
  bags: BagsId,
  turn: number,
): Pixels {
  return paintBike(slug, { rider, people, bags }, turn);
}

/** The bike on its own, parked. */
export function drawParkedBike(slug: BikeSlug): Pixels {
  return paintBike(slug, null, 0);
}

function paintBike(
  slug: BikeSlug,
  load: { rider: RiderId; people: PeopleId; bags: BagsId } | null,
  turn: number,
): Pixels {
  const p = new Pixels(BIKE_SPRITE.width, BIKE_SPRITE.height);
  const look = LOOKS[slug];
  const { main, shade, accent, shape } = look;
  const big = shape === "trail" || shape === "adventure";
  const r = shape === "scooter" ? 5 : big ? 7 : 6;
  const g = BIKE_SPRITE.ground;
  const rear = 21;
  const front = shape === "scooter" ? 46 : 49;
  const axle = g - r;
  // Height of the seat above the ground, and where the hands go.
  const seat = g - (shape === "scooter" ? 15 : big ? 20 : 17);
  const bar = { x: front - (shape === "scooter" ? 5 : 8), y: seat - (big ? 5 : 6) };

  for (const x of [rear, front]) {
    p.disc(x, axle, r, TYRE);
    p.disc(x, axle, r - 2, RIM);
    p.disc(x, axle, r - 3, TYRE);
    if (turn) {
      p.line(x - r + 3, axle, x + r - 3, axle, METAL);
      p.line(x, axle - r + 3, x, axle + r - 3, METAL);
    } else {
      p.line(x - r + 4, axle - r + 4, x + r - 4, axle + r - 4, METAL);
      p.line(x - r + 4, axle + r - 4, x + r - 4, axle - r + 4, METAL);
    }
    p.dot(x, axle, RIM);
  }

  if (shape === "scooter") {
    p.line(front - 4, bar.y + 3, front, axle, METAL, 2);
    p.shape([15, seat + 2, 34, seat + 1, 33, seat + 6, 28, g - 5, 19, g - 6, 15, seat + 5], main);
    p.shape([17, g - 8, 28, g - 9, 27, g - 6, 20, g - 5], accent);
    p.shape([27, g - 6, 41, g - 6, 40, g - 4, 27, g - 4], shade);
    p.shape([39, g - 5, 40, bar.y + 3, 43, bar.y + 2, 45, seat + 4, 42, g - 5], main);
    p.shape([41, bar.y + 5, 44, seat + 3, 43, g - 9], shade);
    p.shape([41, axle - 5, 48, axle - 6, 51, axle - 3, 45, axle - 4], main);
    p.rect(39, bar.y, 5, 3, main);
    p.rect(44, bar.y + 1, 1, 2, 0xfff3b0);
    p.shape([18, seat, 33, seat, 33, seat + 2, 17, seat + 1], SEAT);
    p.rect(14, seat + 3, 2, 2, 0xff5a3c);
    p.rect(15, g - 5, 7, 2, METAL);
  } else if (shape === "underbone") {
    p.line(front - 6, bar.y + 3, front, axle, METAL, 2);
    p.rect(27, g - 10, 8, 6, METAL);
    p.rect(28, g - 8, 6, 1, INK);
    p.shape([13, seat + 1, 32, seat + 1, 37, g - 9, 30, g - 10, 22, seat + 6, 14, seat + 3], main);
    p.shape([22, seat + 5, 31, seat + 5, 34, g - 9, 30, g - 10], shade);
    p.shape([35, g - 6, 38, g - 6, 45, seat + 1, 43, bar.y + 2, 40, bar.y + 3], accent);
    p.shape([42, bar.y + 1, 45, bar.y + 3, 46, seat + 4, 43, seat + 6, 41, bar.y + 4], main);
    p.shape([43, axle - 7, 50, axle - 8, 55, axle - 5, 47, axle - 5], main);
    p.rect(40, bar.y, 5, 3, main);
    p.rect(45, bar.y + 1, 1, 2, 0xfff3b0);
    p.shape([16, seat, 32, seat - 1, 33, seat + 1, 16, seat + 1], SEAT);
    p.rect(12, seat + 2, 2, 1, 0xff5a3c);
    p.line(17, g - 6, 29, g - 5, RIM, 2);
  } else {
    // Frame bikes: engine, exhaust, fork, tank, seat.
    const fork = shape === "trail" ? 0xd9a531 : METAL;
    p.line(front - 7, bar.y + 3, front, axle, fork, 2);
    p.line(rear, axle, 32, g - 8, METAL, 2);
    p.rect(28, seat + 6, 9, g - 6 - (seat + 6), METAL);
    p.rect(29, seat + 8, 7, 1, INK);
    p.rect(29, seat + 10, 7, 1, INK);
    p.line(28, seat + 4, 27, g - 6, shade, 2);
    p.line(37, seat + 4, 38, g - 6, shade, 2);
    p.line(28, g - 6, 38, g - 6, shade, 2);
    p.line(12, big ? seat + 7 : g - 7, 28, big ? seat + 8 : g - 5, RIM, 2);
    if (shape === "classic") {
      p.shape(
        [29, seat + 1, 32, seat - 4, 39, seat - 4, 42, seat, 39, seat + 3, 30, seat + 3],
        main,
      );
      p.shape([33, seat, 40, seat - 1, 39, seat + 2, 33, seat + 2], accent);
      p.shape([13, seat, 28, seat + 1, 28, seat + 3, 14, seat + 2], shade);
      p.rect(43, bar.y + 3, 3, 4, accent);
      p.rect(46, bar.y + 4, 1, 2, 0xfff3b0);
      p.shape([44, axle - 6, 50, axle - 8, 53, axle - 6, 46, axle - 5], main);
      p.shape([15, seat - 1, 29, seat, 30, seat + 1, 15, seat + 1], SEAT);
      p.rect(11, seat, 2, 2, 0xff5a3c);
    } else if (shape === "trail") {
      p.shape(
        [30, seat, 33, seat - 3, 40, seat - 3, 43, seat + 1, 40, seat + 6, 33, seat + 4],
        main,
      );
      p.shape([34, seat, 41, seat, 39, seat + 4, 35, seat + 3], accent);
      p.shape([12, seat, 28, seat + 1, 26, seat + 5, 14, seat + 2], main);
      p.shape([16, seat + 2, 26, seat + 2, 25, seat + 4, 17, seat + 3], accent);
      p.shape([44, seat + 3, 50, seat + 2, 57, seat + 5, 48, seat + 5], main);
      p.shape([42, bar.y + 1, 46, bar.y + 2, 46, seat + 2, 42, seat + 2], accent);
      p.rect(46, bar.y + 4, 1, 2, 0xfff3b0);
      p.shape([14, seat - 1, 31, seat - 1, 32, seat, 14, seat + 1], SEAT);
      p.rect(10, seat + 1, 2, 1, 0xff5a3c);
    } else {
      p.shape(
        [29, seat + 1, 32, seat - 4, 40, seat - 5, 46, seat, 41, seat + 8, 34, seat + 5],
        main,
      );
      p.shape([35, seat, 43, seat - 1, 40, seat + 5, 36, seat + 3], accent);
      p.shape([12, seat, 28, seat + 1, 27, seat + 4, 14, seat + 2], main);
      p.shape([43, seat - 3, 48, seat - 1, 54, seat + 3, 45, seat + 4], main);
      p.shape([44, axle - 7, 50, axle - 9, 54, axle - 6, 46, axle - 6], shade);
      p.line(43, bar.y - 3, 47, bar.y + 3, VISOR, 2);
      p.rect(49, seat, 2, 2, 0xfff3b0);
      p.shape([15, seat - 1, 30, seat, 31, seat + 1, 15, seat + 1], SEAT);
      p.rect(10, seat + 1, 2, 1, 0xff5a3c);
    }
  }

  const two = load?.people === "two";
  let back = two ? 15 : 22;

  if (look.topBox) {
    p.shape([5, seat - 9, 14, seat - 9, 15, seat - 2, 5, seat - 2], main);
    p.rect(5, seat - 5, 10, 1, METAL);
    p.line(8, seat - 1, 15, seat, METAL);
    if (load?.bags === "big") roll(p, 5, seat - 14, 10);
  } else if (load?.bags === "big") {
    // The luggage rack that comes with every bike.
    p.line(5, seat, 16, seat, METAL);
    p.shape([5, seat - 9, 14, seat - 9, 14, seat - 1, 5, seat - 1], BAG);
    p.rect(5, seat - 3, 10, 2, BAG_SHADE);
    p.rect(7, seat - 9, 1, 8, STRAP);
    p.rect(12, seat - 9, 1, 8, STRAP);
    roll(p, 5, seat - 13, 10);
  }

  p.line(bar.x - 1, bar.y + 1, bar.x + 3, bar.y + 1, INK, 1);
  p.line(bar.x + 1, bar.y - 2, bar.x + 1, bar.y, METAL);

  if (two) {
    back = 19;
    seated(p, 19, seat, null, [0xe58ab0, 0xb4577f], FRIEND, FRIEND_SHADE, FRIEND_LEGS, g);
  }
  if (load)
    seated(p, two ? 26 : 25, seat, bar, HELMETS[load.rider], JACKET, JACKET_SHADE, JEANS, g);
  if (load?.bags === "light") {
    const x = two ? back - 5 : 19;
    p.shape([x, seat - 11, x + 4, seat - 12, x + 5, seat - 4, x, seat - 4], BAG);
    p.rect(x, seat - 6, 5, 1, BAG_SHADE);
    p.dot(x + 2, seat - 9, STRAP);
  }

  p.outline(INK);
  return p;
}

function roll(p: Pixels, x: number, y: number, w: number) {
  p.rect(x + 1, y, w - 2, 4, 0x3f8f6a);
  p.rect(x, y + 1, w, 2, 0x3f8f6a);
  p.rect(x + 1, y + 3, w - 2, 1, 0x2a6349);
}

function seated(
  p: Pixels,
  hip: number,
  seat: number,
  hands: { x: number; y: number } | null,
  helmet: [Colour, Colour],
  top: Colour,
  topShade: Colour,
  legs: Colour,
  ground: number,
) {
  const knee = { x: hip + 8, y: seat + 1 };
  const foot = { x: hip + 5, y: Math.min(seat + 10, ground - 6) };
  p.line(hip, seat - 2, knee.x, knee.y - 1, legs, 3);
  p.line(knee.x, knee.y, foot.x, foot.y - 2, legs === JEANS ? JEANS_SHADE : legs, 2);
  p.rect(foot.x, foot.y, 4, 2, SHOE);
  const shoulder = { x: hip + 2, y: seat - 11 };
  p.shape(
    [hip - 1, seat - 1, shoulder.x - 2, shoulder.y, shoulder.x + 3, shoulder.y, hip + 5, seat - 1],
    top,
  );
  p.line(hip - 1, seat - 1, shoulder.x - 2, shoulder.y + 1, topShade);
  if (hands) {
    p.line(shoulder.x + 1, shoulder.y + 2, hands.x - 4, hands.y + 1, topShade, 2);
    p.line(hands.x - 4, hands.y + 1, hands.x, hands.y, topShade, 2);
    p.rect(hands.x, hands.y, 2, 2, SKIN);
  } else {
    p.line(shoulder.x + 1, shoulder.y + 3, shoulder.x + 5, shoulder.y + 6, topShade, 2);
  }
  head(p, shoulder.x + 2, shoulder.y - 5, helmet);
}

/** An open-face helmet, seen from the side. */
function head(p: Pixels, x: number, y: number, [colour, shade]: [Colour, Colour]) {
  p.disc(x, y, 4, colour);
  p.rect(x + 1, y, 4, 4, SKIN);
  p.rect(x + 3, y + 1, 1, 1, INK);
  p.rect(x - 3, y + 2, 4, 2, shade);
  p.rect(x + 1, y - 1, 5, 1, shade);
}

export const PERSON_SPRITE = { width: 20, height: 40, ground: 38 };

/** Someone waiting at the shop. The helmet goes on once we know how they ride. */
export function drawPerson(
  who: "rider" | "friend",
  rider: RiderId | null,
  backpack: boolean,
): Pixels {
  const p = new Pixels(PERSON_SPRITE.width, PERSON_SPRITE.height);
  const g = PERSON_SPRITE.ground;
  const friend = who === "friend";
  const top = friend ? FRIEND : JACKET;
  const shade = friend ? FRIEND_SHADE : JACKET_SHADE;
  const legs = friend ? FRIEND_LEGS : JEANS;
  if (backpack) {
    p.rect(3, g - 23, 5, 11, BAG);
    p.rect(3, g - 16, 5, 2, BAG_SHADE);
  }
  p.rect(7, g - 12, 3, 11, legs);
  p.rect(11, g - 12, 3, 11, friend ? legs : JEANS_SHADE);
  p.rect(7, g - 2, 4, 2, SHOE);
  p.rect(11, g - 2, 4, 2, SHOE);
  p.rect(7, g - 24, 7, 13, top);
  p.rect(9, g - 22, 2, 9, shade);
  p.rect(9, g - 13, 2, 2, SKIN);
  if (rider || friend) {
    head(p, 10, g - 29, friend ? [0xe58ab0, 0xb4577f] : HELMETS[rider!]);
  } else {
    p.disc(10, g - 29, 4, 0x5a3a24);
    p.rect(11, g - 30, 4, 5, SKIN);
    p.rect(13, g - 28, 1, 1, INK);
  }
  p.outline(INK);
  return p;
}

/** The bike nobody has seen yet, under its cover. */
export function drawCoveredBike(): Pixels {
  const p = new Pixels(56, 36);
  p.disc(13, 28, 6, TYRE);
  p.disc(42, 28, 6, TYRE);
  p.disc(13, 28, 3, RIM);
  p.disc(42, 28, 3, RIM);
  p.shape(
    [3, 28, 5, 15, 14, 11, 28, 12, 36, 4, 42, 4, 47, 14, 52, 28, 40, 24, 28, 29, 16, 24],
    0x2f52c2,
  );
  p.shape([3, 28, 5, 15, 9, 13, 8, 27], 0x1f3a94);
  p.shape([36, 4, 40, 4, 34, 25, 28, 28], 0x4b6fe0);
  // "?"
  for (const [x, y, w, h] of [
    [21, 13, 6, 2],
    [26, 14, 2, 4],
    [23, 17, 4, 2],
    [23, 18, 2, 3],
    [23, 23, 2, 2],
  ])
    p.rect(x, y, w, h, 0xffcc00);
  p.outline(INK);
  return p;
}

/** Big bags waiting on the ground. */
export function drawLuggage(): Pixels {
  const p = new Pixels(20, 24);
  p.rect(2, 8, 15, 13, BAG);
  p.rect(2, 18, 15, 3, BAG_SHADE);
  p.rect(5, 8, 1, 13, STRAP);
  p.rect(13, 8, 1, 13, STRAP);
  roll(p, 3, 3, 13);
  p.outline(INK);
  return p;
}

/** A water buffalo in the rice field. */
export function drawBuffalo(): Pixels {
  const p = new Pixels(26, 17);
  const hide = 0x4a4454;
  p.shape([4, 5, 17, 4, 18, 10, 5, 11], hide);
  p.rect(5, 10, 2, 5, hide);
  p.rect(9, 10, 2, 5, 0x383342);
  p.rect(15, 10, 2, 5, hide);
  p.shape([17, 5, 22, 6, 23, 10, 19, 10], hide);
  p.line(18, 4, 15, 2, 0xd8cfc0);
  p.line(21, 5, 23, 2, 0xd8cfc0);
  p.line(3, 6, 2, 10, 0x383342);
  p.outline(INK);
  return p;
}
