import type { RouteId } from "@/content/bike-game";
import { bayer, noise, Pixels, type Colour } from "./pixels";
import { drawBuffalo } from "./sprites";

/** The kinds of country a ride goes through. */
export type Land =
  | "saigon"
  | "mangrove"
  | "highland"
  | "coast"
  | "danang"
  | "karst"
  | "hanoi"
  | "dirt"
  | "river"
  | "trail";

export type Stop = { name: string; land: Land };

/** The places each ride passes, in order. */
export const STOPS: Record<RouteId, Stop[]> = {
  saigon: [
    { name: "Saigon", land: "saigon" },
    { name: "Can Gio", land: "mangrove" },
    { name: "Vung Tau", land: "coast" },
    { name: "Saigon", land: "saigon" },
  ],
  "da-lat": [
    { name: "Saigon", land: "saigon" },
    { name: "Da Lat", land: "highland" },
    { name: "Mui Ne", land: "coast" },
    { name: "Saigon", land: "saigon" },
  ],
  "da-nang": [
    { name: "Saigon", land: "saigon" },
    { name: "Da Lat", land: "highland" },
    { name: "Nha Trang", land: "coast" },
    { name: "Da Nang", land: "danang" },
  ],
  hanoi: [
    { name: "Saigon", land: "saigon" },
    { name: "Da Lat", land: "highland" },
    { name: "Nha Trang", land: "coast" },
    { name: "Da Nang", land: "danang" },
    { name: "Phong Nha", land: "karst" },
    { name: "Hanoi", land: "hanoi" },
  ],
  // No place names: which trails to ride is the shop's advice, not the game's.
  enduro: [
    { name: "Saigon", land: "saigon" },
    { name: "Dirt tracks", land: "dirt" },
    { name: "River crossing", land: "river" },
    { name: "Mountain trail", land: "trail" },
  ],
};

/** Height of the road at the bottom of the picture. */
export const ROAD = 20;

/** Paints a whole landscape. `road` is how far the bike has gone, in pixels. */
export function drawLand(p: Pixels, land: Land, road: number, seconds: number) {
  LANDS[land](p, road, seconds);
}

const LANDS: Record<Land, (p: Pixels, road: number, seconds: number) => void> = {
  saigon(p, road) {
    const base = p.height - ROAD;
    sky(p, [0x0c1a4a, 0x1a2a6c, 0x3b3a86, 0x7a4a8c, 0xd0705e], base);
    stars(p, base * 0.45);
    skyline(p, road * 0.15, base, 0x24307a, 0x8a7bc0, 46, 1);
    each(p, road * 0.15, 260, 10, (x) => landmark(p, x + 60, base));
    skyline(p, road * 0.35, base, 0x141d52, 0xffcc00, 30, 2);
    each(p, road * 0.8, 34, 34, (x, n) => shophouse(p, x, base, n));
    each(p, road, 74, 10, (x) => streetLamp(p, x, base));
    verge(p, road, 0x8a86a8, 0x6d698c);
    asphalt(p, road, 0x2c3350, 0x232943);
  },

  mangrove(p, road, seconds) {
    const base = p.height - ROAD;
    sky(p, [0x5fb7e6, 0x86cdef, 0xb4e2f2, 0xdff3ee], base);
    sun(p, p.width * 0.74, 20, 8, 0xfff3b0);
    clouds(p, road * 0.05 + seconds * 2, 14, 0xffffff);
    hills(p, road * 0.15, base - 14, 6, 60, 0x5fa88a);
    p.rect(0, base - 14, p.width, 14, 0x6fb9c4);
    ripples(p, base - 12, 11, road * 0.3, 0xa9dde0);
    each(p, road * 0.5, 27, 30, (x, n) => mangroveTree(p, x, base - 2, n));
    each(p, road * 0.9, 58, 26, (x, n) => palm(p, x + noise(n) * 20, base, 26 + noise(n + 3) * 10));
    verge(p, road, 0x4f9a4a, 0x3c7d3c);
    asphalt(p, road, 0x565d6e, 0x484e5e);
  },

  highland(p, road, seconds) {
    const base = p.height - ROAD;
    sky(p, [0x86b8dc, 0xa9d0e6, 0xcfe4ea, 0xf2ead6], base);
    clouds(p, road * 0.04 + seconds, 12, 0xf4f9fb);
    hills(p, road * 0.08, base - 34, 15, 95, 0x8fb0c8);
    hills(p, road * 0.16, base - 24, 13, 70, 0x6d98a8);
    hills(p, road * 0.3, base - 14, 9, 52, 0x4b8a72);
    tea(p, road * 0.3, base);
    each(p, road * 0.6, 19, 16, (x, n) =>
      pine(p, x + noise(n) * 8, base - 1, 17 + noise(n + 7) * 9, 0x2f6b52),
    );
    each(p, road * 0.95, 47, 24, (x, n) =>
      pine(p, x + noise(n) * 22, base + 1, 32 + noise(n + 2) * 12, 0x1d4c3c),
    );
    verge(p, road, 0x4c8a4e, 0x386c3e);
    asphalt(p, road, 0x565d6e, 0x484e5e);
  },

  coast(p, road, seconds) {
    const base = p.height - ROAD;
    sky(p, [0x3d9fe0, 0x6bbcec, 0x9fd8f2, 0xd9f2f4], base);
    sun(p, p.width * 0.22, 18, 8, 0xfff3b0);
    clouds(p, road * 0.05 + seconds * 2, 16, 0xffffff);
    const horizon = base - 30;
    each(p, road * 0.06, 150, 50, (x, n) => {
      const h = 9 + noise(n) * 8;
      p.shape(
        [x, horizon, x + 14, horizon - h, x + 24, horizon - h + 3, x + 44, horizon],
        0x5b93b0,
      );
    });
    p.rect(0, horizon, p.width, 20, 0x1f8fb8);
    p.rect(0, horizon + 9, p.width, 11, 0x2fb0c4);
    ripples(p, horizon + 2, 17, road * 0.2 + seconds * 4, 0xaee9ec);
    each(p, road * 0.2, 190, 24, (x) => basketBoat(p, x + 90, horizon + 11));
    p.rect(0, base - 10, p.width, 10, 0xf0d9a0);
    for (let x = 0; x < p.width; x++)
      if ((x + Math.floor(road * 0.5 + Math.sin(seconds * 1.5) * 3)) % 14 < 9)
        p.dot(x, base - 11, 0xffffff);
    each(p, road * 0.9, 52, 28, (x, n) => palm(p, x + noise(n) * 24, base, 34 + noise(n + 1) * 14));
    verge(p, road, 0xe2c587, 0xc9a866);
    asphalt(p, road, 0x565d6e, 0x484e5e);
  },

  danang(p, road, seconds) {
    const base = p.height - ROAD;
    sky(p, [0x2a3f8f, 0x5d5aa8, 0xb06a9c, 0xf08a6a, 0xffc37a], base);
    sun(p, p.width * 0.7, base - 40, 11, 0xffe39a);
    hills(p, road * 0.08, base - 30, 12, 100, 0x4a4b8c);
    skyline(p, road * 0.15, base - 12, 0x33387a, 0xffcc00, 20, 5);
    p.rect(0, base - 14, p.width, 14, 0x4b4f9e);
    ripples(p, base - 12, 11, road * 0.3 + seconds * 3, 0xf3a37c);
    dragonBridge(p, road * 0.45, base);
    each(p, road * 0.95, 88, 26, (x) => palm(p, x, base, 40));
    verge(p, road, 0x3a3f7e, 0x2b2f66);
    asphalt(p, road, 0x3a4163, 0x2f3553);
  },

  karst(p, road, seconds) {
    const base = p.height - ROAD;
    sky(p, [0xf3b562, 0xf7c97e, 0xf9dca0, 0xfbeccb], base);
    sun(p, p.width * 0.3, 26, 10, 0xfff6d8);
    each(p, road * 0.1, 64, 60, (x, n) =>
      tower(p, x, base, 40 + noise(n) * 26, 46, 0xb0a98c, 0xb0a98c, n),
    );
    each(p, road * 0.25, 74, 70, (x, n) =>
      tower(p, x, base - 6, 38 + noise(n + 5) * 34, 50, 0x5b8f63, 0x3f7350, n + 9),
    );
    p.rect(0, base - 12, p.width, 12, 0x8cc152);
    for (let row = 0; row < 3; row++)
      for (let x = 0; x < p.width; x++)
        if ((x + Math.floor(road * (0.4 + row * 0.12))) % (5 + row) === 0)
          p.rect(x, base - 11 + row * 4, 1, 2, 0x5e9a38);
    each(p, road * 0.62, 170, 30, (x) => {
      p.stamp(BUFFALO, x + 100, base - 17);
      farmer(p, x + 134, base - 2);
    });
    verge(p, road, 0x6faa3c, 0x548a2c);
    asphalt(p, road, 0x6a5f5a, 0x5a504c);
    dust(p, road, seconds);
  },

  dirt(p, road, seconds) {
    const base = p.height - ROAD + 2;
    sky(p, [0x58aee0, 0x8accec, 0xc4e6ee, 0xf6ead0], base);
    clouds(p, road * 0.05 + seconds * 2, 14, 0xffffff);
    hills(p, road * 0.12, base - 28, 12, 84, 0x7fae9a);
    hills(p, road * 0.28, base - 14, 8, 58, 0x4f8f5c);
    each(p, road * 0.5, 25, 26, (x, n) =>
      jungleTree(p, x, base, 30 + noise(n) * 14, 0x3a8a4c, 0x2c6f3e),
    );
    p.rect(0, base - 6, p.width, 8, 0x3f8a42);
    each(p, road * 0.95, 23, 16, (x, n) =>
      fern(p, x + Math.round(noise(n) * 14), base, n & 1 ? 0x57a84a : 0x2f7a3a),
    );
    track(p, road, 0xb5522c, 0x8f3c1e, 0xd97a48);
    dust(p, road, seconds);
  },

  river(p, road, seconds) {
    const base = p.height - ROAD + 2;
    sky(p, [0x7cc0d8, 0xa6d6dc, 0xcfe8dc, 0xeaf3dc], base);
    hills(p, road * 0.1, base - 36, 14, 90, 0x86b3a4);
    hills(p, road * 0.22, base - 22, 10, 62, 0x4f8f6c);
    each(p, road * 0.45, 21, 26, (x, n) =>
      jungleTree(p, x, base - 6, 26 + noise(n) * 18, 0x2f7d4f, 0x236140),
    );
    p.rect(0, base - 8, p.width, 6, 0xc9b98a);
    each(p, road * 0.45, 17, 10, (x, n) =>
      p.disc(Math.round(x), base - 5, 2 + Math.round(noise(n) * 2), n & 1 ? 0x8f8a84 : 0xaaa49c),
    );
    p.rect(0, base - 3, p.width, ROAD + 1, 0x4a9c90);
    p.rect(0, base + 8, p.width, ROAD, 0x5fae9e);
    ripples(p, base - 1, 18, road + seconds * 8, 0xb9e6dc);
    each(p, road, 83, 12, (x) => {
      p.disc(x + 6, p.height - 3, 4, 0x7d7873);
      p.rect(x + 3, p.height - 7, 5, 1, 0xb5aaa2);
    });
  },

  trail(p, road, seconds) {
    const base = p.height - ROAD + 2;
    sky(p, [0xf0a868, 0xf5c088, 0xf8d8ac, 0xf4e8cc], base);
    sun(p, p.width * 0.72, 24, 9, 0xfff6d8);
    hills(p, road * 0.06, base - 46, 22, 120, 0xc99a94);
    hills(p, road * 0.13, base - 32, 18, 84, 0x94758c);
    hills(p, road * 0.24, base - 18, 13, 60, 0x5a6a74);
    clouds(p, road * 0.16 + seconds * 3, base - 42, 0xf9ead2);
    each(p, road * 0.55, 31, 20, (x, n) =>
      pine(p, x + noise(n) * 12, base, 26 + noise(n + 3) * 14, 0x2f5a4c),
    );
    p.rect(0, base - 4, p.width, 6, 0x4a7a40);
    each(p, road * 0.95, 29, 16, (x, n) => fern(p, x + Math.round(noise(n) * 18), base, 0x5f9444));
    track(p, road, 0x9c4a2c, 0x74331c, 0xc26a42);
    dust(p, road, seconds);
  },

  hanoi(p, road, seconds) {
    const base = p.height - ROAD;
    sky(p, [0x231f5c, 0x43347e, 0x7d4a90, 0xc9668a, 0xf59a78], base);
    stars(p, base * 0.3);
    skyline(p, road * 0.12, base - 10, 0x3a2f72, 0xffcc00, 26, 8);
    p.rect(0, base - 18, p.width, 18, 0x4a3f86);
    ripples(p, base - 16, 14, road * 0.2 + seconds * 2, 0xe0859a);
    each(p, road * 0.22, 230, 40, (x) => turtleTower(p, x + 120, base - 8));
    each(p, road * 0.7, 64, 40, (x, n) => roundTree(p, x + noise(n) * 26, base, 24 + noise(n) * 8));
    each(p, road * 0.98, 92, 20, (x, n) => lanternPost(p, x + 30, base, n));
    verge(p, road, 0x554a8c, 0x40386e);
    asphalt(p, road, 0x2f2d52, 0x262445);
  },
};

/** How much the ground throws the bike about, in pixels. */
export function bumpiness(land: Land): number {
  return land === "dirt" || land === "trail" ? 3 : 1;
}

/** Water around the wheels, painted over the bike. */
export function drawSplash(p: Pixels, x: number, seconds: number) {
  const y = p.height - 9;
  p.rect(x + 8, y, 48, 5, 0x5fae9e);
  for (const wheel of [x + 13, x + 42]) {
    for (let i = 0; i < 12; i++) {
      const age = (seconds * 2.6 + noise(i + wheel)) % 1;
      const out = (noise(i * 3) - 0.75) * 26 * age;
      p.rect(
        wheel + 7 + out,
        y - Math.sin(age * Math.PI) * (6 + noise(i) * 11),
        2,
        1,
        i % 3 ? 0xd9f2f0 : 0xffffff,
      );
    }
    p.rect(wheel - 2, y, 17, 1, 0xffffff);
  }
}

const BUFFALO = drawBuffalo();

/** A red-earth track instead of a road. */
function track(p: Pixels, road: number, c: Colour, dark: Colour, light: Colour) {
  const y = p.height - ROAD + 2;
  for (let x = 0; x < p.width; x++) {
    const at = Math.floor(x + road);
    const top = y + Math.round(Math.sin(at / 9) + Math.sin(at / 23));
    p.rect(x, top, 1, p.height - top, c);
    p.dot(x, top, light);
    if (noise(at) > 0.55) p.rect(x, y + 6 + noise(at >> 2) * 3, 1, 2, dark);
    if (noise(at + 5) > 0.93) p.rect(x, y + 4 + noise(at + 2) * 12, 2, 1, light);
  }
  each(p, road, 61, 6, (x, n) => {
    p.rect(x + noise(n) * 40, p.height - 5, 5, 3, 0x8a7f7a);
    p.rect(x + noise(n) * 40 + 1, p.height - 6, 3, 1, 0xb5aaa2);
  });
}

function fern(p: Pixels, x: number, base: number, c: Colour) {
  for (const [ex, ey] of [
    [-7, -3],
    [-5, -8],
    [0, -10],
    [5, -8],
    [7, -3],
  ])
    p.line(x, base, x + ex, base + ey, c, 2);
}

/** A tall jungle tree with a flat crown. */
function jungleTree(p: Pixels, x: number, base: number, h: number, c: Colour, dark: Colour) {
  x = Math.round(x);
  h = Math.round(h);
  p.rect(x + 11, base - h, 3, h, 0x5b4636);
  p.rect(x + 13, base - h, 1, h, 0x43342a);
  p.disc(x + 5, base - h + 2, 7, dark);
  p.disc(x + 20, base - h + 2, 7, dark);
  p.disc(x + 12, base - h - 3, 9, c);
  p.line(x + 6, base - h + 8, x + 6, base - h + 18, dark);
  p.line(x + 19, base - h + 8, x + 19, base - h + 15, dark);
}

/** Calls `draw` for every repeated thing in view, `gap` pixels apart. */
function each(
  p: Pixels,
  scroll: number,
  gap: number,
  width: number,
  draw: (x: number, n: number) => void,
) {
  const first = Math.floor((scroll - width - gap) / gap);
  for (let n = first; n * gap - scroll < p.width + gap; n++) draw(Math.round(n * gap - scroll), n);
}

function sky(p: Pixels, colours: Colour[], height: number) {
  for (let y = 0; y < height; y++) {
    const at = (y / height) * (colours.length - 1);
    const band = Math.floor(at);
    // A narrow dotted edge between two flat bands, like old consoles did.
    const share = Math.max(0, Math.min(1, (at - band - 0.35) / 0.3));
    for (let x = 0; x < p.width; x++)
      p.dot(x, y, bayer(x, y) < share ? colours[band + 1] : colours[band]);
  }
}

function stars(p: Pixels, height: number) {
  for (let i = 0; i < 26; i++)
    p.dot(noise(i) * p.width, noise(i + 50) * height, i % 4 ? 0x9aa8e0 : 0xffffff);
}

function sun(p: Pixels, x: number, y: number, r: number, c: Colour) {
  p.disc(Math.round(x), Math.round(y), r, c);
}

function clouds(p: Pixels, scroll: number, y: number, c: Colour) {
  each(p, scroll, 92, 40, (x, n) => {
    const top = y + Math.round(noise(n) * 14);
    const w = 18 + Math.round(noise(n + 4) * 14);
    p.rect(x, top + 3, w, 3, c);
    p.rect(x + 4, top + 1, w - 10, 3, c);
    p.rect(x + 7, top, 6, 2, c);
  });
}

function hills(p: Pixels, scroll: number, top: number, swing: number, length: number, c: Colour) {
  const bottom = p.height - ROAD;
  for (let x = 0; x < p.width; x++) {
    const at = (x + scroll) / length;
    const y = Math.round(top + (Math.sin(at * 6.283) + Math.sin(at * 2.61 + 1.3)) * swing * 0.5);
    p.rect(x, y, 1, bottom - y, c);
  }
}

function skyline(
  p: Pixels,
  scroll: number,
  base: number,
  c: Colour,
  light: Colour,
  max: number,
  seed: number,
) {
  each(p, scroll, 15, 16, (x, n) => {
    const h = Math.round(10 + noise(n * 3 + seed) * max);
    const w = 11 + Math.round(noise(n + seed * 9) * 5);
    p.rect(x, base - h, w, h, c);
    for (let y = base - h + 3; y < base - 2; y += 4)
      for (let i = 2; i < w - 2; i += 3)
        if (noise(n * 31 + y * 7 + i * 3 + seed) > 0.6) p.rect(x + i, y, 1, 2, light);
  });
}

/** Saigon's two best-known towers. */
function landmark(p: Pixels, x: number, base: number) {
  const c = 0x24307a;
  p.rect(x, base - 58, 9, 58, c);
  p.rect(x + 9, base - 66, 9, 66, c);
  p.rect(x + 3, base - 74, 12, 74, c);
  p.rect(x + 7, base - 82, 4, 10, c);
  p.rect(x + 9, base - 90, 1, 10, c);
  p.dot(x + 9, base - 91, 0xff5a3c);
  for (let y = base - 70; y < base - 4; y += 4) p.rect(x + 8, y, 1, 2, 0x8a7bc0);
  p.shape([x + 70, base, x + 71, base - 48, x + 76, base - 60, x + 81, base - 46, x + 82, base], c);
  p.rect(x + 80, base - 42, 9, 2, c);
}

const FRONTS: [Colour, Colour][] = [
  [0xd9a05b, 0xa8733a],
  [0x4f9a94, 0x35706c],
  [0xc7685a, 0x964539],
  [0x8f86c9, 0x655d9c],
];

function shophouse(p: Pixels, x: number, base: number, n: number) {
  const [wall, dark] = FRONTS[((n % 4) + 4) % 4];
  const h = 28 + Math.round(noise(n + 12) * 12);
  p.rect(x, base - h, 32, h, wall);
  p.rect(x + 31, base - h, 1, h, dark);
  p.rect(x, base - h, 32, 2, dark);
  for (let y = base - h + 5; y < base - 18; y += 9)
    for (const i of [4, 13, 22]) {
      p.rect(x + i, y, 5, 5, noise(n * 5 + y + i) > 0.45 ? 0xffe08a : 0x2a3260);
      p.rect(x + i - 1, y + 5, 7, 1, dark);
    }
  p.rect(x + 3, base - 12, 26, 12, 0x2a3260);
  p.rect(x + 5, base - 10, 22, 10, 0xffc65c);
  for (let i = 0; i < 28; i++) p.rect(x + 2 + i, base - 15, 1, 4, i % 6 < 3 ? 0xde2e0c : 0xf4f7fa);
}

function streetLamp(p: Pixels, x: number, base: number) {
  p.rect(x, base - 38, 1, 40, 0x0a1638);
  p.rect(x, base - 38, 6, 1, 0x0a1638);
  p.rect(x + 4, base - 37, 3, 2, 0xfff3b0);
}

function mangroveTree(p: Pixels, x: number, base: number, n: number) {
  const h = 9 + Math.round(noise(n) * 6);
  for (const i of [-4, -1, 2, 5]) p.line(x + 10, base - 6, x + 10 + i * 1.6, base, 0x5c4630);
  p.disc(x + 10, base - 6 - h / 2, 6, 0x2f7d4f);
  p.disc(x + 4, base - 6, 4, 0x3a915c);
  p.disc(x + 16, base - 7, 4, 0x276a44);
}

function palm(p: Pixels, x: number, base: number, h: number) {
  x = Math.round(x);
  h = Math.round(h);
  for (let i = 0; i < h; i++) {
    const lean = Math.round((i / h) * (i / h) * 7);
    p.rect(x + lean, base - i, 2, 1, i % 4 === 0 ? 0x6b4a2c : 0x8c6540);
  }
  const [tx, ty] = [x + 7, base - h];
  const leaves: [number, number, number, number][] = [
    [-8, -5, -13, 2],
    [-5, -8, -10, -7],
    [5, -8, 11, -7],
    [8, -5, 14, 2],
    [3, -3, 8, 7],
    [-3, -3, -7, 7],
  ];
  leaves.forEach(([mx, my, ex, ey], i) => {
    const c = i % 2 ? 0x2f8f4e : 0x23703c;
    p.line(tx, ty, tx + mx, ty + my, c, 2);
    p.line(tx + mx, ty + my, tx + ex, ty + ey, c, 2);
  });
  p.rect(tx - 1, ty + 1, 2, 2, 0x5c3a1e);
  p.rect(tx + 2, ty + 1, 2, 2, 0x5c3a1e);
}

function pine(p: Pixels, x: number, base: number, h: number, c: Colour) {
  x = Math.round(x);
  h = Math.round(h);
  p.rect(x - 1, base - 5, 2, 5, 0x4a3423);
  for (let i = 0; i < h; i++) {
    const w = Math.round((i / h) * h * 0.28 + ((i % 7) / 7) * 2.5);
    p.rect(x - w, base - 4 - h + i, w * 2 + 1, 1, c);
  }
}

/** Rows of tea on the hills around Da Lat. */
function tea(p: Pixels, scroll: number, base: number) {
  p.rect(0, base - 8, p.width, 8, 0x5fa35a);
  for (let y = base - 7; y < base; y += 3)
    for (let x = 0; x < p.width; x++)
      if ((x + Math.floor(scroll) + y) % 5 < 3) p.dot(x, y, 0x3f8047);
}

function ripples(p: Pixels, top: number, height: number, scroll: number, c: Colour) {
  for (let y = 0; y < height; y += 3)
    each(p, scroll + y * 13, 31, 6, (x, n) =>
      p.rect(x + noise(n + y) * 20, top + y, 3 + (n & 3), 1, c),
    );
}

/** The round woven boats of the central coast. */
function basketBoat(p: Pixels, x: number, y: number) {
  p.shape([x, y, x + 11, y, x + 9, y + 4, x + 2, y + 4], 0x8c5a2c);
  p.rect(x, y, 12, 1, 0xd9a05b);
}

/** Da Nang's Dragon Bridge. */
function dragonBridge(p: Pixels, scroll: number, base: number) {
  p.rect(0, base - 12, p.width, 3, 0x232a62);
  each(p, scroll, 168, 60, (x) => {
    p.rect(x + 28, base - 10, 5, 10, 0x232a62);
    p.rect(x + 112, base - 10, 5, 10, 0x232a62);
    let last = 0;
    for (let i = 0; i < 150; i++) {
      const y = Math.round(base - 13 - Math.abs(Math.sin((i / 150) * Math.PI * 2.5)) * 25);
      p.rect(x + i, y, 2, 4, i % 5 === 0 ? 0xb97a12 : 0xffcc00);
      if (i % 9 === 0) p.rect(x + i, y + 4, 1, base - 12 - (y + 4), 0xb97a12);
      last = y;
    }
    // Head
    p.shape(
      [x + 148, last - 2, x + 158, last - 6, x + 165, last, x + 156, last + 5, x + 148, last + 4],
      0xffcc00,
    );
    p.line(x + 154, last - 6, x + 149, last - 11, 0xffe39a);
    p.dot(x + 158, last - 2, 0xde2e0c);
    p.line(x + 158, last + 3, x + 164, last + 3, 0xde2e0c);
  });
}

/** A limestone tower with trees growing on it. */
function tower(
  p: Pixels,
  x: number,
  base: number,
  h: number,
  w: number,
  c: Colour,
  dark: Colour,
  n: number,
) {
  for (let i = 0; i < w; i++) {
    const at = i / (w - 1);
    const round = Math.pow(Math.sin(at * Math.PI), 0.45);
    const y = Math.round(base - h * round - noise(n * 17 + Math.floor(i / 3)) * 3);
    p.rect(x + i, y, 1, base - y, at > 0.62 ? dark : c);
    if (c !== dark && noise(n * 7 + i) > 0.72)
      p.rect(x + i, y + 6 + noise(n + i * 3) * h * 0.5, 1, 5, 0xd8cfae);
  }
}

function farmer(p: Pixels, x: number, base: number) {
  p.rect(x + 2, base - 9, 4, 6, 0x7a4b8f);
  p.rect(x + 2, base - 3, 1, 3, 0x3a2a22);
  p.rect(x + 5, base - 3, 1, 3, 0x3a2a22);
  p.rect(x + 3, base - 11, 2, 2, 0xe8b48c);
  p.shape([x - 1, base - 11, x + 4, base - 15, x + 8, base - 11], 0xe0b45c);
}

function dust(p: Pixels, road: number, seconds: number) {
  for (let i = 0; i < 5; i++) {
    const x = p.width * 0.5 - 28 - ((seconds * 40 + i * 9) % 36);
    p.dot(x, p.height - 8 - noise(i + Math.floor(road / 9)) * 5, 0xd8c6a4);
  }
}

/** The tower in the middle of Hoan Kiem lake. */
function turtleTower(p: Pixels, x: number, base: number) {
  p.rect(x - 6, base - 2, 34, 4, 0x2f5a44);
  p.rect(x, base - 11, 22, 9, 0xd8cfae);
  p.rect(x + 3, base - 19, 16, 8, 0xc4ba94);
  p.rect(x + 7, base - 25, 8, 6, 0xd8cfae);
  p.shape([x + 5, base - 25, x + 11, base - 30, x + 17, base - 25], 0x7a5a4a);
  for (const i of [3, 9, 15]) p.rect(x + i, base - 8, 4, 6, 0x3a2f72);
  for (const i of [6, 12]) p.rect(x + i, base - 17, 4, 5, 0x3a2f72);
  p.rect(x + 10, base - 23, 2, 3, 0x3a2f72);
}

function roundTree(p: Pixels, x: number, base: number, h: number) {
  x = Math.round(x);
  h = Math.round(h);
  p.rect(x + 9, base - h + 6, 3, h - 6, 0x2c2142);
  p.disc(x + 10, base - h, 9, 0x2f4f5c);
  p.disc(x + 3, base - h + 5, 6, 0x294553);
  p.disc(x + 17, base - h + 5, 6, 0x243d4b);
}

function lanternPost(p: Pixels, x: number, base: number, n: number) {
  p.rect(x, base - 34, 1, 36, 0x1a1640);
  p.rect(x, base - 34, 9, 1, 0x1a1640);
  p.rect(x + 7, base - 33, 1, 2, 0x1a1640);
  const c = n & 1 ? 0xffcc00 : 0xff5a3c;
  p.rect(x + 5, base - 31, 5, 5, c);
  p.rect(x + 4, base - 30, 7, 3, c);
  p.rect(x + 7, base - 26, 1, 2, 0xffe39a);
}

function verge(p: Pixels, road: number, c: Colour, dark: Colour) {
  const y = p.height - ROAD;
  p.rect(0, y, p.width, 4, c);
  for (let x = 0; x < p.width; x++)
    if (noise(Math.floor(x + road)) > 0.7) p.rect(x, y + 1, 1, 2, dark);
}

function asphalt(p: Pixels, road: number, c: Colour, dark: Colour) {
  const y = p.height - ROAD + 4;
  p.rect(0, y, p.width, ROAD - 4, c);
  p.rect(0, y, p.width, 1, dark);
  for (let x = 0; x < p.width; x++) {
    const at = Math.floor(x + road);
    if (((at % 24) + 24) % 24 < 12) p.rect(x, y + 11, 1, 2, 0xf4e6b8);
    if (noise(at) > 0.9) p.dot(x, y + 3 + noise(at + 9) * 12, dark);
  }
}

/** The shop front the game starts from, with its lantern. */
export function drawShop(p: Pixels, seconds: number) {
  drawLand(p, "saigon", 12, seconds);
  const base = p.height - ROAD + 1;
  const x = Math.round(p.width / 2) - 62;
  p.rect(x, base - 52, 124, 52, 0xe9dcc0);
  p.rect(x, base - 52, 124, 3, 0xb09a6c);
  p.rect(x + 121, base - 49, 3, 49, 0xc9b78e);
  p.rect(x + 6, base - 34, 112, 34, 0x1a2350);
  p.rect(x + 8, base - 32, 108, 32, 0xffd27a);
  p.rect(x + 8, base - 32, 108, 5, 0xe9ac4c);
  // Tyres and tools on the wall
  for (const i of [14, 26, 101]) {
    p.disc(x + i + 3, base - 20, 5, 0x20242e);
    p.disc(x + i + 3, base - 20, 2, 0xffd27a);
  }
  for (let i = 0; i < 124; i++) p.rect(x + i, base - 40, 1, 7, i % 12 < 6 ? 0xde2e0c : 0xf4f7fa);
  p.rect(x, base - 33, 124, 1, 0xa81f18);
  // The lantern, swinging a little
  const swing = Math.round(Math.sin(seconds * 1.6) * 1.4);
  for (const i of [-1, 125]) {
    p.rect(x + i, base - 50, 1, 6, 0x0a1638);
    const lx = x + i - 4 + swing;
    p.rect(lx + 2, base - 44, 5, 1, 0xffcc00);
    p.rect(lx + 1, base - 43, 7, 9, 0xde2e0c);
    p.rect(lx, base - 41, 9, 5, 0xde2e0c);
    p.rect(lx + 3, base - 42, 2, 7, 0xff7a52);
    p.rect(lx + 2, base - 34, 5, 1, 0xffcc00);
    p.rect(lx + 4, base - 33, 1, 4, 0xffcc00);
  }
}
