// @ts-expect-error -- the matcher Next.js itself uses for redirects; it ships without types.
import { pathToRegexp } from "next/dist/compiled/path-to-regexp";
import { describe, expect, it } from "vitest";
import { oldSiteRedirects } from "./redirects";

const rules = oldSiteRedirects().map((r) => ({ ...r, match: pathToRegexp(r.source) }));

/** Where an old address lands: the first rule that matches, as Next.js does. */
const landing = (path: string) => rules.find((r) => r.match.test(path))?.destination;

describe("old shop addresses", () => {
  it("find the bike by its number, whatever the name before it", () => {
    expect(landing("/shop/yamaha-nvx-125-155-12")).toBe("/bikes/yamaha-nvx125");
    expect(landing("/shop/yamaha-nvx-125-12")).toBe("/bikes/yamaha-nvx125");
    expect(landing("/shop/honda-xr-150-36")).toBe("/bikes/honda-xr150");
    expect(landing("/shop/scooters-5/yamaha-nvx-125-12")).toBe("/bikes/yamaha-nvx125");
  });

  it("stay in the visitor's language", () => {
    expect(landing("/fr/shop/yamaha-nvx-125-12")).toBe("/fr/bikes/yamaha-nvx125");
    expect(landing("/ko_KR/shop/yamaha-nvx-125-12")).toBe("/ko/bikes/yamaha-nvx125");
    expect(landing("/ja/shop/yamaha-nvx-125-12")).toBe("/bikes/yamaha-nvx125");
  });

  it("don't take a category, or a longer number, for a bike", () => {
    expect(landing("/shop/category/motorcycle-12")).toBe("/bikes");
    expect(landing("/shop/some-bike-112")).toBe("/bikes");
    expect(landing("/shop/yamaha-mio-125cc-11")).toBe("/bikes");
    expect(landing("/shop/cart")).toBe("/book");
  });
});
