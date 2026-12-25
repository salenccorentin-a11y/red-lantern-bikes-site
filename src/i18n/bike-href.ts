// Apart from paths.ts, which browsers load too: this one needs the bikes' texts.

import { pageSlug } from "@/content/bikes";
import type { Locale } from "./config";
import { localize } from "./paths";

/** A bike's page; the NVX155 is on the NVX125/155 page, opened on the 155. */
export function bikeHref(lang: Locale, slug: string): string {
  const page = pageSlug(slug);
  return localize(lang, `/bikes/${page}`) + (page === slug ? "" : `#${slug}`);
}
