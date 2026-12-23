import { describe, expect, it } from "vitest";
import { GUIDE_TRANSLATIONS, existsIn, localize, splitLocale } from "@/i18n/paths";
import { BIKE_CONTENT } from "../bikes";
import { FRENCH_GUIDES } from "./fr";
import { oldSiteRedirects } from "@/seo/redirects";
import { POSTS } from "./index";

describe("French guides", () => {
  it("each go with an English guide, and every listed translation exists", () => {
    for (const g of FRENCH_GUIDES) {
      expect(
        POSTS.some((p) => p.path === g.english),
        g.slug,
      ).toBe(true);
    }
    const listed = Object.entries(GUIDE_TRANSLATIONS)
      .filter(([path]) => path !== "/blog")
      .map(([, to]) => to.fr)
      .sort();
    expect(FRENCH_GUIDES.map((g) => g.path).sort()).toEqual(listed);
  });

  it("only link to pages and sections that exist", () => {
    const pages = new Set([
      ...["", "/bikes", "/one-way", "/faq", "/contact", "/book", "/blog"].map((p) => `/fr${p}`),
      ...Object.keys(BIKE_CONTENT).map((slug) => `/fr/bikes/${slug}`),
      ...FRENCH_GUIDES.map((g) => g.path),
      ...POSTS.map((p) => p.path),
    ]);
    for (const g of FRENCH_GUIDES) {
      for (const [, href] of g.html.matchAll(/href="([^"]+)"/g)) {
        if (href.startsWith("#")) expect(g.html, href).toContain(`id="${href.slice(1)}"`);
        else expect(pages.has(href), `${g.slug}: ${href}`).toBe(true);
      }
    }
  });

  it("switch between the two languages", () => {
    const english = "/blog/news-2/vietnam-motorbike-itinerary";
    const french = "/fr/blog/itineraire-moto-vietnam";
    expect(localize("fr", english)).toBe(french);
    expect(splitLocale(french)).toEqual({ lang: "fr", path: english });
    expect(localize("ko", "/blog")).toBe("/blog");
    expect(existsIn("ko", english)).toBe(false);
    expect(existsIn("fr", "/blog/news-2/mekong-delta-by-motorbike")).toBe(false);
  });

  it("are not sent elsewhere by the old site's redirects", () => {
    const sources = oldSiteRedirects().map((r) => r.source);
    expect(sources).not.toContain("/fr/blog");
    expect(sources).not.toContain("/fr/blog/:path*");
    // Old category addresses end in -1, -2 or -3 (/fr/blog/voyager-1).
    for (const g of FRENCH_GUIDES) expect(g.slug).not.toMatch(/-[123]$/);
  });
});
