// A tiny picture made of pixels, drawn in code. Everything in the game is
// painted here and copied to the canvas once per frame, so the game has no
// image files to download and looks the same on every screen.

/** 0xRRGGBB. */
export type Colour = number;

export class Pixels {
  readonly rgba: Uint8ClampedArray<ArrayBuffer>;
  private readonly words: Uint32Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    const bytes = new ArrayBuffer(width * height * 4);
    this.rgba = new Uint8ClampedArray(bytes);
    this.words = new Uint32Array(bytes);
  }

  dot(x: number, y: number, c: Colour) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.words[y * this.width + x] =
      (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;
  }

  filled(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false;
    return this.words[y * this.width + x] !== 0;
  }

  rect(x: number, y: number, w: number, h: number, c: Colour) {
    x = Math.floor(x);
    y = Math.floor(y);
    const right = Math.min(this.width, x + w);
    const bottom = Math.min(this.height, y + h);
    for (let py = Math.max(0, y); py < bottom; py++)
      for (let px = Math.max(0, x); px < right; px++) this.dot(px, py, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Colour, thick = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      this.rect(x, y, thick, thick, c);
    }
  }

  disc(cx: number, cy: number, r: number, c: Colour) {
    const reach = r * r + r * 0.6;
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) if (x * x + y * y <= reach) this.dot(cx + x, cy + y, c);
  }

  /** A filled shape from its corners: [x, y, x, y, …]. */
  shape(points: number[], c: Colour) {
    const ys = points.filter((_, i) => i % 2 === 1);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const cuts: number[] = [];
      for (let i = 0; i < points.length; i += 2) {
        const [ax, ay] = [points[i], points[i + 1]];
        const [bx, by] = [points[(i + 2) % points.length], points[(i + 3) % points.length]];
        if (ay === by) {
          if (y === ay) cuts.push(ax, bx);
        } else if (y >= Math.min(ay, by) && y <= Math.max(ay, by)) {
          cuts.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
        }
      }
      if (!cuts.length) continue;
      const from = Math.round(Math.min(...cuts));
      this.rect(from, y, Math.round(Math.max(...cuts)) - from + 1, 1, c);
    }
  }

  /** Copies another picture on top; its empty pixels stay see-through. */
  stamp(other: Pixels, x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    for (let sy = Math.max(0, -y); sy < other.height && sy + y < this.height; sy++)
      for (let sx = Math.max(0, -x); sx < other.width && sx + x < this.width; sx++) {
        const word = other.words[sy * other.width + sx];
        if (word) this.words[(sy + y) * this.width + sx + x] = word;
      }
  }

  /** Draws a one-pixel dark edge around whatever is painted so far. */
  outline(c: Colour) {
    const edge: number[] = [];
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (
          !this.filled(x, y) &&
          (this.filled(x - 1, y) ||
            this.filled(x + 1, y) ||
            this.filled(x, y - 1) ||
            this.filled(x, y + 1))
        )
          edge.push(x, y);
    for (let i = 0; i < edge.length; i += 2) this.dot(edge[i], edge[i + 1], c);
  }

  /** Replaces a share (0 to 1) of the picture with another one, in a dot pattern. */
  dissolve(next: Pixels, share: number) {
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (bayer(x, y) < share) {
          const i = y * this.width + x;
          this.words[i] = next.words[i];
        }
  }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The classic 4 × 4 dot pattern, from 0 to 1. */
export function bayer(x: number, y: number): number {
  return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

/** The same "random" number (0 to 1) for the same n, so scenery never flickers. */
export function noise(n: number): number {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}
