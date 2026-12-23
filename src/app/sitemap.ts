import type { MetadataRoute } from "next";
import { BIKE_CONTENT } from "@/content/bikes";
import { POSTS, CATEGORIES } from "@/content/blog";
import { LOCALES } from "@/i18n/config";
import { GUIDE_TRANSLATIONS, isTranslatedPath, localize } from "@/i18n/paths";
import { siteUrl } from "@/seo/site";

// Built from the content files, so it needs no database. Private pages
// (staff, customers' booking pages) are left out. Pages that exist in French
// and Korean are listed once per language, each naming the others.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages: { path: string; priority: number; lastModified?: string }[] = [
    { path: "/", priority: 1 },
    { path: "/book", priority: 0.9 },
    { path: "/bikes", priority: 0.9 },
    { path: "/choose-your-bike", priority: 0.7 },
    { path: "/one-way", priority: 0.9 },
    { path: "/about", priority: 0.5 },
    { path: "/faq", priority: 0.6 },
    { path: "/contact", priority: 0.5 },
    { path: "/blog", priority: 0.6 },
    { path: "/terms", priority: 0.2 },
    { path: "/privacy", priority: 0.2 },
    ...Object.keys(BIKE_CONTENT).map((slug) => ({ path: `/bikes/${slug}`, priority: 0.8 })),
    ...CATEGORIES.map((c) => ({ path: `/blog/${c.slug}`, priority: 0.4 })),
    ...POSTS.map((p) => ({ path: p.path, priority: 0.6, lastModified: p.date ?? undefined })),
  ];
  return pages.flatMap((p) => {
    const translation = GUIDE_TRANSLATIONS[p.path];
    if (translation) {
      const languages = { en: base + p.path, fr: base + translation.fr };
      return Object.values(languages).map((url) => ({
        url,
        priority: p.priority,
        lastModified: p.lastModified,
        alternates: { languages },
      }));
    }
    if (!isTranslatedPath(p.path)) {
      return [{ url: base + p.path, priority: p.priority, lastModified: p.lastModified }];
    }
    const languages = Object.fromEntries(LOCALES.map((l) => [l, base + localize(l, p.path)]));
    return LOCALES.map((lang) => ({
      url: base + localize(lang, p.path),
      priority: p.priority,
      lastModified: p.lastModified,
      alternates: { languages },
    }));
  });
}
