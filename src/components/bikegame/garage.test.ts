import { describe, expect, it } from "vitest";
import { park } from "./garage";

/** A small phone, a phone, a small laptop, a tablet. */
const WIDTHS = [140, 167, 127, 230];
/** The most bikes there can be with nobody, one or two people next to them. */
const MOST = [13, 6, 4];

describe("choose your bike: parking", () => {
  it("gives every bike its own place inside the picture", () => {
    for (const width of WIDTHS)
      MOST.forEach((most, crowd) => {
        for (let count = 0; count <= most; count++) {
          const spots = park(count, width, crowd);
          const label = `${count} bikes, ${crowd} people, ${width} wide`;
          expect(spots, label).toHaveLength(count);
          expect(new Set(spots.map((s) => `${s.x},${s.y}`)).size, label).toBe(count);
          for (const { x, y } of spots) {
            expect(x, label).toBeGreaterThanOrEqual(0);
            expect(x + 46, label).toBeLessThanOrEqual(width);
            expect(y, label).toBeLessThan(116);
          }
        }
      });
  });
});
