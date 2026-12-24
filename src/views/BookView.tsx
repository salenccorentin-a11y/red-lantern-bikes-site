// The booking page, in any language (/book, /fr/book, /ko/book).

import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import styles from "@/app/(en)/(booking)/book/book.module.css";
import { BookingForm } from "@/app/(en)/(booking)/book/BookingForm";
import { PageHeader } from "@/components/PageHeader";
import { addOnText, getMessages, kindLabel } from "@/i18n";
import { type Locale } from "@/i18n/config";
import { languageAlternates, localize } from "@/i18n/paths";
import { parseAlso } from "@/lib/bike-list";
import { parseIsoDate, todayInSaigon } from "@/lib/dates";
import { db } from "@/lib/db";
import { loadCatalog } from "@/server/catalog";
import { shareMetadata } from "@/seo/share";

type Query = Promise<Record<string, string | string[] | undefined>>;

export function bookMetadata(lang: Locale): Metadata {
  const t = getMessages(lang).book;
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: languageAlternates(lang, "/book"),
    ...shareMetadata({ lang, path: "/book" }),
  };
}

export function BookView({ lang, searchParams }: { lang: Locale; searchParams: Query }) {
  const t = getMessages(lang).book;
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <main className={styles.page}>
        <Suspense fallback={<p className={styles.loading}>{t.loading}</p>}>
          <BookingLoader lang={lang} searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function BookingLoader({ lang, searchParams }: { lang: Locale; searchParams: Query }) {
  // Links like /book?model=honda-xr150&dropoff=HANOI preselect the trip.
  const query = await searchParams;
  // Prices and availability must be current, so load them for each visit.
  await connection();
  const loaded = await loadCatalog(db);
  // Bike kinds and extras come from the database in English.
  const catalog = {
    ...loaded,
    models: loaded.models.map((m) => ({ ...m, kind: kindLabel(lang, m.kind) })),
    addOns: loaded.addOns.map((a) => ({ ...a, ...addOnText(lang, a.slug, a) })),
  };
  const model = catalog.models.find((m) => m.slug === query.model);
  const also = parseAlso(typeof query.also === "string" ? query.also : null).map(
    (slug) => catalog.models.find((m) => m.slug === slug)?.id ?? null,
  );
  const dropoff = catalog.routes.find((r) => r.toCity === query.dropoff)?.toCity ?? "SAIGON";
  const m = getMessages(lang);
  // Dates kept in the address (?start=&end=), so a reload keeps the trip.
  const today = todayInSaigon();
  const isDay = (v: unknown): v is string => typeof v === "string" && parseIsoDate(v) !== null;
  const start = isDay(query.start) && query.start >= today ? query.start : "";
  const end = start && isDay(query.end) && query.end >= start ? query.end : "";
  return (
    <BookingForm
      catalog={catalog}
      today={today}
      initialStart={start}
      initialEnd={end}
      cancelHref={localize(lang, "/faq#cancel")}
      initialModelId={model?.id ?? null}
      initialAlso={also}
      initialDropoff={dropoff}
      lang={lang}
      t={m.book}
      common={m.common}
    />
  );
}
