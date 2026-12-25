// The bikes list, in any language (/bikes, /fr/bikes, /ko/bikes).

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import styles from "@/app/(en)/(public)/content.module.css";
import { BikeCard } from "@/components/BikeCard";
import cardStyles from "@/components/BikeCard.module.css";
import { PageHeader } from "@/components/PageHeader";
import { PriceTable } from "@/components/PriceTable";
import ui from "@/components/ui.module.css";
import { rentingFor } from "@/content/renting";
import { getMessages } from "@/i18n";
import { type Locale } from "@/i18n/config";
import { languageAlternates } from "@/i18n/paths";
import { hasNoClutch } from "@/lib/bike-order";
import { db } from "@/lib/db";
import { getSettings } from "@/server/availability";
import { listModels } from "@/server/fleet";
import luggageReady from "../../public/photos/luggage-ready.webp";
import { shareMetadata } from "@/seo/share";

export function bikesMetadata(lang: Locale): Metadata {
  const t = getMessages(lang).bikes;
  return {
    // English title kept from the old /shop page, which now redirects here.
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: languageAlternates(lang, "/bikes"),
    ...shareMetadata({ lang, path: "/bikes" }),
  };
}

export function BikesView({ lang }: { lang: Locale }) {
  const t = getMessages(lang).bikes;
  const renting = rentingFor(lang);
  return (
    <>
      <PageHeader
        title={t.title}
        intro={t.intro}
        photo={{ src: luggageReady, alt: t.photoAlt, position: "50% 55%" }}
      />
      <main className={ui.sectionMist}>
        <div className={styles.page}>
          {/* No licence link here (owner, 2026-11-21): the FAQ and each bike page cover it. */}
          <p className={styles.prose}>
            {t.pricesNote}
            {renting && (
              <>
                {" "}
                <a href="#prices" className={ui.link}>
                  {renting.prices.jump}
                </a>
                .
              </>
            )}
          </p>
          {/* The game is in English only for now (owner, 2026-12-23). */}
          {lang === "en" && (
            <p className={styles.prose}>
              Not sure which one?{" "}
              <Link href="/choose-your-bike" className={ui.link}>
                Answer four questions and see the ones that fit your trip
              </Link>
              .
            </p>
          )}
          <Suspense fallback={<div style={{ minHeight: 900 }} />}>
            <AllBikes lang={lang} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function AllBikes({ lang }: { lang: Locale }) {
  await connection();
  const [models, settings] = await Promise.all([listModels(db), getSettings(db)]);
  const { bikes: t, common } = getMessages(lang);
  const groups = [
    {
      title: common.noClutch,
      note: t.noClutchNote,
      models: models.filter((m) => hasNoClutch(m.kind)),
    },
    {
      title: common.withClutch,
      note: t.withClutchNote,
      models: models.filter((m) => !hasNoClutch(m.kind)),
    },
  ];
  const renting = rentingFor(lang);
  return (
    <>
      {groups
        .filter((g) => g.models.length > 0)
        .map((g) => (
          <section key={g.title} className={cardStyles.group}>
            <h2>{g.title}</h2>
            <p className={cardStyles.groupNote}>{g.note}</p>
            <div className={cardStyles.grid}>
              {g.models.map((m) => (
                <BikeCard key={m.slug} model={m} usdRate={settings.usdToVndRate} lang={lang} />
              ))}
            </div>
          </section>
        ))}
      {renting && (
        <section id="prices" className={cardStyles.group}>
          <h2>{renting.prices.allTitle}</h2>
          <p className={cardStyles.groupNote}>{renting.prices.note}</p>
          <PriceTable
            models={models}
            usdRate={settings.usdToVndRate}
            lang={lang}
            title={renting.prices.allTitle}
          />
        </section>
      )}
    </>
  );
}
