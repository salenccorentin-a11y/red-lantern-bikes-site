import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { workshopHeaders } from "./workshop";

const PUBLIC = join(process.cwd(), "public");
const html = readFileSync(join(PUBLIC, "workshop/index.html"), "utf8");
const sw = readFileSync(join(PUBLIC, "workshop/sw.js"), "utf8");

describe("customer Workshop", () => {
  it("stays out of search engines and is not announced anywhere", () => {
    for (const source of ["/workshop", "/workshop/:path*"]) {
      const rule = workshopHeaders().find((r) => r.source === source);
      expect(rule?.headers).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    }
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(JSON.stringify(sitemap())).not.toContain("workshop");
    expect(JSON.stringify(robots())).not.toContain("workshop");
  });

  it("loads nothing from other servers, so it works offline", () => {
    expect(html).not.toMatch(/cdnjs|jsdelivr|googleapis|gstatic/);
  });

  it("saves only files that exist (one missing file would cancel the offline copy)", () => {
    const files: string[] = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)![1]);
    expect(files).toContain("/workshop");
    for (const file of files.filter((f) => f !== "/workshop")) {
      expect(existsSync(join(PUBLIC, file.split("?")[0])), file).toBe(true);
    }
  });
});
