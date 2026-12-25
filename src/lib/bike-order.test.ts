import { describe, expect, it } from "vitest";
import { BIKE_MODELS } from "@/db/seed-data";
import { hasNoClutch, inBikeOrder } from "./bike-order";

describe("inBikeOrder", () => {
  it("puts the bikes without a clutch first, then the others, cheapest first", () => {
    const order = inBikeOrder(BIKE_MODELS.map((m) => ({ ...m })));
    const none = order.filter((m) => hasNoClutch(m.kind));
    expect(none.map((m) => m.slug)).toEqual([
      "wave-alpha-110",
      "honda-vision-110cc",
      "yamaha-nvx125",
      "yamaha-nvx155",
    ]);
    expect(order.slice(0, 4)).toEqual(none);
    const rates = order.slice(4).map((m) => m.dailyRate);
    expect(rates).toEqual([...rates].sort((a, b) => a - b));
    expect(order.at(-1)?.slug).toBe("kawasaki-versys-x300");
  });

  it("keeps the given order for the same price, and leaves the list itself alone", () => {
    const list = [
      { slug: "b", kind: "Manual", dailyRate: 2 },
      { slug: "a", kind: "Manual sport", dailyRate: 2 },
      { slug: "c", kind: "Scooter", dailyRate: 9 },
    ];
    expect(inBikeOrder(list).map((m) => m.slug)).toEqual(["c", "b", "a"]);
    expect(list.map((m) => m.slug)).toEqual(["b", "a", "c"]);
  });
});
