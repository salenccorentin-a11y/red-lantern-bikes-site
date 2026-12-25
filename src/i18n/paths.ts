// Addresses in each language. Only these pages exist in French and Korean;
// links to any other page (about, terms, privacy) stay in English. The blog is
// in English, with some guides also in French at their own addresses.

import type { Metadata } from "next";
import { LOCALES, PREFIXED_LOCALES, type Locale } from "./config";

const TRANSLATED_PATHS = [
  /^\/$/,
  /^\/bikes(\/[^/]+)?$/,
  /^\/one-way$/,
  /^\/faq$/,
  /^\/contact$/,
  /^\/book$/,
  /^\/booking\/[^/]+$/,
];

/** Blog pages with a French version: English address → French address. */
export const GUIDE_TRANSLATIONS: Record<string, { fr: string }> = {
  "/blog": { fr: "/fr/blog" },
  "/blog/news-2/vietnam-motorbike-itinerary": { fr: "/fr/blog/itineraire-moto-vietnam" },
  "/blog/news-2/ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3": {
    fr: "/fr/blog/saigon-hanoi-a-moto",
  },
  "/blog/news-2/best-time-to-ride-vietnam-by-motorbike": {
    fr: "/fr/blog/quand-partir-vietnam-moto",
  },
  "/blog/news-2/riding-a-motorbike-in-vietnam-tips": {
    fr: "/fr/blog/conduire-moto-vietnam-conseils",
  },
  "/blog/news-2/best-motorbikes-to-rent-in-vietnam-2026-4": {
    fr: "/fr/blog/quelle-moto-louer-vietnam",
  },
};

/** Whether a page (by its English address) exists in a language. */
export function existsIn(lang: Locale, path: string): boolean {
  if (isTranslatedPath(path)) return true;
  return path in GUIDE_TRANSLATIONS && (lang === "en" || lang === "fr");
}

export function isTranslatedPath(pathname: string): boolean {
  return TRANSLATED_PATHS.some((pattern) => pattern.test(pathname));
}

/**
 * The address of a page in a language: "/bikes" → "/fr/bikes". Query and
 * #anchor are kept. Pages without a translation keep their English address.
 */
export function localize(lang: Locale, href: string): string {
  const match = /^([^?#]*)(.*)$/.exec(href)!;
  const [pathname, rest] = [match[1] || "/", match[2]];
  if (lang === "fr" && pathname in GUIDE_TRANSLATIONS) {
    return GUIDE_TRANSLATIONS[pathname].fr + rest;
  }
  if (lang === "en" || !isTranslatedPath(pathname)) return href;
  return `/${lang}${pathname === "/" ? "" : pathname}${rest}`;
}

/** "/fr/bikes" → { lang: "fr", path: "/bikes" }; "/bikes" → { lang: "en", path: "/bikes" }. */
export function splitLocale(pathname: string): { lang: Locale; path: string } {
  const guide = Object.entries(GUIDE_TRANSLATIONS).find(([, to]) => to.fr === pathname);
  if (guide) return { lang: "fr", path: guide[0] };
  for (const lang of PREFIXED_LOCALES) {
    if (pathname === `/${lang}`) return { lang, path: "/" };
    if (pathname.startsWith(`/${lang}/`)) return { lang, path: pathname.slice(lang.length + 1) };
  }
  return { lang: "en", path: pathname };
}

/**
 * Canonical address and the other languages (hreflang), for a translated
 * page's metadata. English is also the default for other languages.
 */
export function languageAlternates(lang: Locale, path: string): Metadata["alternates"] {
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((l) => [l, localize(l, path)]),
  );
  languages["x-default"] = path;
  return { canonical: localize(lang, path), languages };
}

/** The same for a blog page: English and, when there is one, French. */
export function guideAlternates(lang: "en" | "fr", path: string): Metadata["alternates"] {
  const translation = GUIDE_TRANSLATIONS[path];
  if (!translation) return { canonical: path };
  return {
    canonical: lang === "fr" ? translation.fr : path,
    languages: { en: path, fr: translation.fr, "x-default": path },
  };
}
