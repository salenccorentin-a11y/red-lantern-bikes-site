import type { Answers, BikeSlug } from "@/content/bike-game";
import { Pixels, type Colour } from "./pixels";
import { drawShop, ROAD } from "./scenery";
import { BIKE_SPRITE, drawLuggage, drawParkedBike, drawPerson, PERSON_SPRITE } from "./sprites";

// The whole fleet parked outside the shop. After each answer the bikes that
// don't fit ride off to the right and the others roll together. Going back
// brings them in again from the left.

/** A bike fills the 46 pixels from the 11th on of its 64-pixel picture. */
const BIKE = { width: 46, left: 11 };
/** Height of the shop at the top of the picture; the forecourt is below it. */
const SHOP = 64;
const FORECOURT = SHOP - ROAD + 1;
/** Pixels of road for half a turn of a wheel. */
const HALF_TURN = 5;

type Spot = { x: number; y: number };
type Move = { from: Spot; to: Spot; start: number; seconds: number; kind: "roll" | "leave" };
type Parked = { slug: BikeSlug; at: Spot; move: Move | null; here: boolean };

export class Garage {
  private bikes: Parked[] = [];
  private stay: readonly BikeSlug[] = [];
  private crowd = 0;
  private width = 0;
  private time = 0;
  private shop = new Pixels(1, SHOP);
  private readonly sprites = new Map<BikeSlug, Pixels[]>();

  /** Which bikes are left, and how many people stand next to them. */
  keep(stay: readonly BikeSlug[], crowd: number, animate: boolean) {
    this.stay = stay;
    this.crowd = crowd;
    if (!this.width) return;
    this.arrange(animate);
  }

  paint(p: Pixels, answers: Partial<Answers>, seconds: number, step: number) {
    this.time += step;
    if (p.width !== this.width) {
      this.width = p.width;
      this.shop = new Pixels(p.width, SHOP);
      this.arrange(false);
    }
    drawShop(this.shop, seconds);
    p.stamp(this.shop, 0, 0);
    drawForecourt(p);

    const bikes = this.bikes.filter((b) => b.here);
    for (const bike of bikes) this.drive(bike);
    const things = bikes.map((bike) => ({ y: bike.at.y, draw: () => this.drawBike(p, bike) }));
    things.push(...this.people(p, answers, seconds));
    // Furthest first, so the ones in front cover them.
    things.sort((a, b) => a.y - b.y).forEach((thing) => thing.draw());
  }

  /** Sends every bike to its place: out of the picture, or into the new rows. */
  private arrange(animate: boolean) {
    const spots = park(this.stay.length, this.width, this.crowd);
    const before = this.bikes;
    const leaving = before
      .filter((b) => b.here && !this.stay.includes(b.slug))
      .sort((a, b) => b.at.x - a.at.x);
    const wait = leaving.some((b) => b.move?.kind !== "leave") ? 0.55 : 0;

    const staying = this.stay.map((slug, i): Parked => {
      const to = spots[i];
      const known = before.find((b) => b.slug === slug && b.here);
      if (!animate) return { slug, at: to, move: null, here: true };
      const from = known?.at ?? { x: -BIKE_SPRITE.width - i * 14, y: to.y };
      const start = this.time + (known ? wait : 0);
      const move: Move = { from, to, start, seconds: known ? 0.6 : 0.9, kind: "roll" };
      return { slug, at: from, move, here: true };
    });
    const gone = animate
      ? leaving.map((bike, i): Parked => {
          if (bike.move?.kind === "leave") return bike;
          const to = { x: this.width + BIKE_SPRITE.width, y: bike.at.y };
          const start = this.time + i * 0.07;
          return { ...bike, move: { from: bike.at, to, start, seconds: 1.1, kind: "leave" } };
        })
      : [];
    this.bikes = [...staying, ...gone];
  }

  private drive(bike: Parked) {
    const { move } = bike;
    if (!move) return;
    const t = Math.min(1, Math.max(0, (this.time - move.start) / move.seconds));
    // Riding off gathers speed; rolling into place slows down.
    const share = move.kind === "leave" ? t * t : 1 - (1 - t) ** 2;
    bike.at = {
      x: move.from.x + (move.to.x - move.from.x) * share,
      y: move.from.y + (move.to.y - move.from.y) * share,
    };
    if (t < 1) return;
    bike.move = null;
    bike.here = move.kind !== "leave";
  }

  private drawBike(p: Pixels, bike: Parked) {
    let turns = this.sprites.get(bike.slug);
    if (!turns) {
      turns = [0, 1].map((turn) => drawParkedBike(bike.slug, turn));
      this.sprites.set(bike.slug, turns);
    }
    const x = Math.round(bike.at.x);
    const y = Math.round(bike.at.y);
    p.rect(x + 4, y - 1, BIKE.width - 6, 2, SHADOW);
    const turn = Math.abs(Math.floor(x / HALF_TURN)) % 2;
    const leaving = bike.move?.kind === "leave" && this.time >= bike.move.start;
    const bounce = leaving && turn ? 1 : 0;
    p.stamp(turns[turn], x - BIKE.left, y - BIKE_SPRITE.ground - bounce);
    if (leaving) puff(p, x, y - 5, this.time - bike.move!.start);
  }

  private people(p: Pixels, { rider, people, bags }: Partial<Answers>, seconds: number) {
    if (!rider) return [];
    const breathe = Math.floor(seconds * 1.6) % 2;
    const { left } = plan(this.stay.length, this.width, this.crowd);
    const two = people === "two";
    const things: { y: number; draw: () => void }[] = [];
    const stand = (sprite: Pixels, x: number, y: number, up: number) =>
      things.push({ y, draw: () => p.stamp(sprite, x, y - PERSON_SPRITE.ground - up) });
    stand(
      drawPerson("rider", rider, bags === "light" && !two),
      left + (two ? 15 : 0),
      104,
      breathe ? 0 : 1,
    );
    if (two) stand(drawPerson("friend", null, bags === "light"), left - 2, 101, breathe);
    if (bags === "big") {
      const luggage = drawLuggage();
      things.push({ y: 114, draw: () => p.stamp(luggage, left + (two ? 7 : 1), 114 - 21) });
    }
    return things;
  }
}

const SHADOW: Colour = 0x57547a;
const PAVING: Colour = 0x8a86a8;
const JOINT: Colour = 0x787498;

/** Paving slabs, with the light of the shop on the nearest ones. */
function drawForecourt(p: Pixels) {
  p.rect(0, FORECOURT, p.width, p.height - FORECOURT, PAVING);
  const middle = p.width / 2;
  p.shape([middle - 54, FORECOURT, middle + 54, FORECOURT, middle + 66, 57, middle - 66, 57], GLOW);
  p.rect(0, FORECOURT, p.width, 1, SHADOW);
  // The joints spread out towards the front.
  for (const y of [51, 60, 73, 91]) p.rect(0, y, p.width, 1, JOINT);
  for (let i = -14; i <= 14; i++)
    p.line(
      Math.round(middle + i * 15),
      FORECOURT + 1,
      Math.round(middle + i * 25),
      p.height - 1,
      JOINT,
    );
}
const GLOW: Colour = 0xb8a596;

/** Exhaust smoke left behind by a bike that rides off. */
function puff(p: Pixels, x: number, y: number, seconds: number) {
  for (let i = 0; i < 3; i++) {
    const age = seconds * 3 - i * 0.5;
    if (age < 0 || age > 2) continue;
    p.disc(Math.round(x - 3 - i * 5), Math.round(y - age * 3), age < 1 ? 2 : 1, 0xd9dbe8);
  }
}

/** Room for the people on the left, in pixels. */
const CROWD_WIDTH = [0, 22, 36];
/** Bikes closer together than this hide each other, so they take another row. */
const CLEAR = 44;
/** Where the wheels of each row stand, from the back of the forecourt to the front. */
const ROW_GROUND = [[104], [80, 109], [63, 87, 111], [48, 69, 90, 111]];

function spacing(perRow: number, room: number): number {
  return perRow > 1 ? Math.min(54, (room - BIKE.width) / (perRow - 1)) : 0;
}

type Plan = { rows: number[]; gap: number; slant: number; left: number };

/** As few rows as possible without hiding the bikes, the longer ones in front. */
function plan(count: number, width: number, crowd: number): Plan {
  const room = width - CROWD_WIDTH[crowd] - 6;
  let lines = Math.min(1, count);
  while (lines && lines < Math.min(ROW_GROUND.length, count)) {
    const perRow = Math.ceil(count / lines);
    if (perRow === 1 || spacing(perRow, room) >= CLEAR) break;
    lines++;
  }
  const rows = Array.from({ length: lines }, (_, i) => Math.floor((count + i) / lines));
  const widest = Math.max(0, ...rows);
  const gap = spacing(widest, room);
  // One bike to a row: each stands a little further on than the one behind.
  const slant = widest === 1 && lines > 1 ? Math.min(18, (room - BIKE.width) / (lines - 1)) : 0;
  const bikes = widest ? gap * (widest - 1) + slant * (lines - 1) + BIKE.width : 0;
  const left = Math.max(3, Math.round((width - bikes - CROWD_WIDTH[crowd]) / 2));
  return { rows, gap, slant, left };
}

/** A place for each bike, back row first. */
export function park(count: number, width: number, crowd: number): Spot[] {
  const { rows, gap, slant, left } = plan(count, width, crowd);
  const widest = Math.max(0, ...rows);
  return rows.flatMap((perRow, row) =>
    Array.from({ length: perRow }, (_, i) => ({
      // A shorter row sits in the middle of the longest one.
      x: left + CROWD_WIDTH[crowd] + ((widest - perRow) * gap) / 2 + i * gap + row * slant,
      y: ROW_GROUND[rows.length - 1][row],
    })),
  );
}
