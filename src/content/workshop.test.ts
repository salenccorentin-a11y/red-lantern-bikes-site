import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BIKE_CONTENT, pageSlug } from "./bikes";
import { GUIDES } from "./blog/guides";
import { WORKSHOP_BIKES, workshopPicture } from "./workshop";

describe("customer Workshop", () => {
  it("has a picture for every bike page that shows it", () => {
    for (const slug of WORKSHOP_BIKES) {
      expect(pageSlug(slug), slug).toBe(slug);
      expect(BIKE_CONTENT[slug], slug).toBeDefined();
      expect(existsSync(`public${workshopPicture(slug)}`), slug).toBe(true);
    }
    expect(readdirSync("public/photos/workshop")).toHaveLength(WORKSHOP_BIKES.length);
  });

  it("is never linked from a blog post: the address is for renters", () => {
    for (const post of GUIDES)
      expect(post.html, post.postSlug).not.toMatch(/href="[^"]*\/workshop/);
  });
});
