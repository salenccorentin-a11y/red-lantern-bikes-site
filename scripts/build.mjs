// `npm run build`: next build without the memory cap of the running site.
//
// Railway's `web` service has NODE_OPTIONS=--max-old-space-size=512 to keep the
// live site small (owner, 2026-12-21). Railway passes it to the build as well,
// where the type check needs more: the deploy of 2c19331 failed on it.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const options = (process.env.NODE_OPTIONS ?? "")
  .split(/\s+/)
  .filter((option) => option && !/^--max[-_]old[-_]space[-_]size=/.test(option))
  .join(" ");

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const { status } = spawnSync(process.execPath, [next, "build", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, NODE_OPTIONS: options },
});
process.exit(status ?? 1);
