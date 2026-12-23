// A bike's own page, in any language (/bikes/honda-xr150, /fr/bikes/…, /ko/bikes/…).
//
// Built ahead of time from src/content/bikes.ts, so the title and
// description are in the page head straight away (search engines need that)
// and unknown bikes are a real 404. Prices load live inside the page.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import bike from "@/app/(en)/(public)/bikes/[slug]/bike.module.css";
import styles from "@/app/(en)/(public)/content.module.css";
import { BikePhotos } from "@/components/BikePhotos";
import photoStyles from "@/components/BikePhotos.module.css";
import { EngineChoice } from "@/components/EngineChoice";
import { SharedElement } from "@/components/motion/SharedElement";
import { BreadcrumbData } from "@/components/StructuredData";
import ui from "@/components/ui.module.css";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import galleries from "@/content/bike-gallery.json";
import { BUSINESS } from "@/content/business";
import { BIKE_CONTENT, SHARED_PAGES, pageSlug, type BikeFacts } from "@/content/bikes";
import { POSTS } from "@/content/blog";
import { WORKSHOP_BIKES, WORKSHOP_PICTURE, workshopPicture } from "@/content/workshop";
import { FRENCH_GUIDES } from "@/content/blog/fr";
import { BIKE_MODELS } from "@/db/seed-data";
import {
  bikeContent,
  bikeFacts,
  cityName,
  getMessages,
  includedFor,
  modelContent,
  kindLabel,
  licenceText,
} from "@/i18n";
import { fill, type Locale } from "@/i18n/config";
import { languageAlternates, localize } from "@/i18n/paths";
import { db } from "@/lib/db";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import { MONTHLY_FROM_DAYS, WEEKLY_FROM_DAYS, pricedTiers, savingVsDaily } from "@/lib/pricing";
import { getSettings } from "@/server/availability";
import { PHOTO_PLACEHOLDER, studioPhoto } from "@/server/bike-photo";
import { listModels, type PublicModel } from "@/server/fleet";
import { modelOnSale } from "@/server/model-on-sale";
import { shareMetadata } from "@/seo/share";

export function bikeSlugs() {
  return Object.keys(BIKE_CONTENT).map((slug) => ({ slug }));
}

export async function bikeMetadata(lang: Locale, slug: string): Promise<Metadata> {
  // A model shown on another model's page: that page has the title.
  if (pageSlug(slug) !== slug) return {};
  let content = bikeContent(lang, slug);
  if (!content) {
    // A model added from the staff area.
    const model = await modelOnSale(slug);
    content = model ? modelContent(lang, model) : undefined;
  }
  if (!content) return {};
  // English wording from the old site's product pages.
  return {
    title: { absolute: content.seoTitle },
    description: content.seoDescription,
    alternates: languageAlternates(lang, `/bikes/${slug}`),
    ...shareMetadata({
      lang,
      path: `/bikes/${slug}`,
      images: [{ url: studioPhoto(slug), width: 1200, height: 800 }],
    }),
  };
}

// The model's name from the fleet list, for the photo description (a staff
// rename in settings won't change it, which is fine for that).
/** The only bike pages that mention the licence (owner, 2026-11-22: not to
 *  scare customers off; the shop asks about licences in private messages). */
const LICENCE_ON_PAGE = ["kawasaki-versys-x300", "honda-cb150x", "yamaha-wr155r"];

const MODEL_NAME: Record<string, string> = Object.fromEntries(
  BIKE_MODELS.map((m) => [m.slug, m.name]),
);

export async function BikeView({ lang, slug }: { lang: Locale; slug: string }) {
  // The NVX155 has no page of its own: it's the NVX125/155 page, opened on
  // the 155 (see SHARED_PAGES).
  const page = pageSlug(slug);
  if (page !== slug) permanentRedirect(`${localize(lang, `/bikes/${page}`)}#${slug}`);
  // The original twelve are known ahead; a model added from the staff area
  // is looked up (cached), so an unknown address is still a real 404.
  const added = BIKE_CONTENT[slug] ? null : await modelOnSale(slug);
  if (!BIKE_CONTENT[slug] && !added) notFound();
  const name = SHARED_PAGES[slug]?.name ?? MODEL_NAME[slug] ?? added?.name ?? "";
  const t = getMessages(lang).bike;
  return (
    <main className={bike.main}>
      <BreadcrumbData
        items={[
          { name: BUSINESS.name, path: localize(lang, "/") },
          { name: getMessages(lang).nav.bikes, path: localize(lang, "/bikes") },
          { name, path: localize(lang, `/bikes/${slug}`) },
        ]}
      />
      <div className={styles.page}>
        <Link href={localize(lang, "/bikes")} className={styles.back}>
          {t.allBikes}
        </Link>
        <article>
          <div className={bike.top}>
            {/* Outside the loading step, so the photos are there the moment
                the page opens and the card's photo can grow into the first. */}
            <div className={bike.imagePanel}>
              <Photos lang={lang} slug={slug} name={name} />
            </div>
            <Suspense fallback={<div style={{ minHeight: 420 }} />}>
              <BikeInfo lang={lang} slug={slug} />
            </Suspense>
          </div>
          <Suspense fallback={null}>
            <BikeMore lang={lang} slug={slug} />
          </Suspense>
          <WorkshopGuide lang={lang} slug={slug} name={name} />
          <RouteGuides lang={lang} slug={slug} />
        </article>
      </div>
    </main>
  );
}

// Prices and fleet numbers are edited by staff, so they're read on each
// visit. cache() lets the two parts below share one database read.
// A shared page (NVX125/155) has one "variant" per model on sale, in the
// order of SHARED_PAGES; any other page has just its own model.
const loadBike = cache(async (slug: string) => {
  await connection();
  const [models, settings] = await Promise.all([listModels(db), getSettings(db)]);
  const slugs = SHARED_PAGES[slug]?.slugs ?? [slug];
  const variants = slugs.flatMap((s) => models.filter((m) => m.slug === s));
  if (variants.length === 0) notFound();
  return { model: variants[0], variants, settings };
});

async function BikeInfo({ lang, slug }: { lang: Locale; slug: string }) {
  const { model, variants, settings } = await loadBike(slug);
  const content = bikeContent(lang, slug) ?? modelContent(lang, model);
  const t = getMessages(lang).bike;
  const shared = variants.length > 1;

  // On a shared page, each engine's facts and prices are in a panel; CSS
  // shows the panels of the engine checked in EngineChoice (.variants).
  return (
    <div className={shared ? bike.variants : undefined}>
      <p className={bike.kind}>{kindLabel(lang, model.kind)}</p>
      <h1 className={bike.name}>{shared ? SHARED_PAGES[slug].name : model.name}</h1>
      {shared && (
        <EngineChoice
          legend={t.chooseEngine}
          options={variants.map((v) => ({
            slug: v.slug,
            // "Yamaha NVX155" → "NVX155": the brand is in the title above.
            label: v.name.replace(/^\S+\s+/, ""),
            detail: `${formatVnd(v.dailyRate)} ${getMessages(lang).common.aDay}`,
          }))}
        />
      )}
      {variants.map((v, i) => (
        <div key={v.slug} data-panel={i}>
          <QuickFacts lang={lang} facts={bikeFacts(v.slug)} bestUse={content?.bestFor[0]} />
        </div>
      ))}
      {content && <p className={bike.description}>{content.description}</p>}
      {variants.map((v, i) => (
        <div key={v.slug} data-panel={i}>
          <Prices lang={lang} model={v} settings={settings} />
        </div>
      ))}
    </div>
  );
}

/** One model's prices, booking buttons and the phone booking bar. */
function Prices({
  lang,
  model,
  settings,
}: {
  lang: Locale;
  model: PublicModel;
  settings: Awaited<ReturnType<typeof getSettings>>;
}) {
  const t = getMessages(lang).bike;
  const usd = (vnd: number) => formatUsdApprox(vnd, settings.usdToVndRate);
  const to = (href: string) => localize(lang, href);
  const [barBefore, barAfter = ""] = t.barFrom.split("{price}");

  return (
    <>
      <h2 className={bike.priceTitle}>{t.pricePerDay}</h2>
      <ul className={bike.tiers}>
        {tierRows(lang, model).map(([label, rate]) => (
          <li key={label} className={bike.tier}>
            <span className={bike.tierLabel}>{label}</span>
            <b className={bike.tierPrice}>{formatVnd(rate)}</b>
            <span className={bike.tierUsd}>{usd(rate)}</span>
          </li>
        ))}
      </ul>
      {model.oneWayFees.length > 0 && (
        <p className={bike.oneWay}>{oneWayLine(lang, model.oneWayFees)}</p>
      )}

      <p className={bike.saving}>
        {fill(t.savingStart, { weekDays: WEEKLY_FROM_DAYS })}{" "}
        <b>{formatVnd(savingVsDaily(model, WEEKLY_FROM_DAYS))}</b>
        {fill(t.savingMiddle, { monthDays: MONTHLY_FROM_DAYS })}{" "}
        <b>{formatVnd(savingVsDaily(model, MONTHLY_FROM_DAYS))}</b>
        {t.savingEnd}
      </p>

      <div className={ui.actions} style={{ marginTop: 24 }}>
        <Link href={to(`/book?model=${model.slug}`)} className={ui.primary}>
          {t.bookThis}
        </Link>
        {model.oneWayFees.length > 0 && (
          <Link href={to(`/book?model=${model.slug}&dropoff=HANOI`)} className={ui.ghostLight}>
            {t.rideOneWay}
          </Link>
        )}
        <WhatsAppLink
          label={getMessages(lang).common.askWhatsApp}
          message={fill(t.whatsappMessage, { name: model.name })}
        />
      </div>
      <p className={bike.small}>
        {fill(t.depositNote, { deposit: formatVnd(settings.depositVnd) })}
      </p>

      {/* Phones: the price and the button stay in reach while scrolling. */}
      <div className={bike.mobileBar} data-bottom-bar>
        <p className={bike.mobileBarPrice}>
          {barBefore}
          {/* The price and "a day" stay together on one line. */}
          <span className={bike.nowrap}>
            {/* "From" the lowest price per day, on the longest rental (owner,
                2026-11-22: it showed the 1–6 day price, the highest). */}
            <b>{formatVnd(Math.min(...pricedTiers(model).map((tier) => tier.rate)))}</b>
            {barAfter}
          </span>
        </p>
        <Link href={to(`/book?model=${model.slug}`)} className={bike.mobileBarCta}>
          {t.bookThis}
        </Link>
      </div>
    </>
  );
}

async function BikeMore({ lang, slug }: { lang: Locale; slug: string }) {
  const { model, variants } = await loadBike(slug);
  const content = bikeContent(lang, slug) ?? modelContent(lang, model);
  const facts = bikeFacts(slug);
  const t = getMessages(lang).bike;
  // A shared page counts the bikes of all its engines.
  const units = variants.reduce((n, v) => n + v.units, 0);

  return (
    <>
      <div className={bike.details}>
        {/* A shared page's engines differ: their facts are in the panels above. */}
        {variants.length === 1 && <Specs lang={lang} facts={facts} />}
        {content && content.bestFor.length > 0 && (
          <section>
            <h2>{t.goodFor}</h2>
            <ul className={bike.tags}>
              {content.bestFor.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p className={bike.small}>
              {units === 1 ? t.unitsOne : fill(t.unitsMany, { n: units })}
            </p>
          </section>
        )}
        {/* The shop's choice: the permit wording only on 150cc and bigger
            bikes, the same for all of them; nothing on the small ones. */}
        {LICENCE_ON_PAGE.includes(slug) && (
          <section>
            <h2>{t.licence}</h2>
            <p>{licenceText(lang, "IDP_OR_A1")}</p>
          </section>
        )}
        <section>
          <h2>{t.included}</h2>
          <ul className={bike.included}>
            {includedFor(lang).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

/** The customer Workshop (/workshop), shown but not linked: only renters get
 *  the address (owner, 2026-12-16). Nothing for a bike that isn't in it. */
function WorkshopGuide({ lang, slug, name }: { lang: Locale; slug: string; name: string }) {
  if (!WORKSHOP_BIKES.includes(slug)) return null;
  const t = getMessages(lang).bike;
  return (
    <section className={bike.workshop}>
      <div className={bike.workshopPicture}>
        <Image
          src={workshopPicture(slug)}
          alt={fill(t.workshopAlt, { name })}
          {...WORKSHOP_PICTURE}
          sizes="(max-width: 699px) 88vw, 480px"
        />
      </div>
      <div className={bike.workshopText}>
        <h2>{t.workshopTitle}</h2>
        <p>{fill(t.workshopText, { name })}</p>
      </div>
    </section>
  );
}

/** The season guide suits every bike; it closes the list. */
const ALL_BIKES_GUIDE = "/blog/news-2/best-time-to-ride-vietnam-by-motorbike";

/** Blog posts that name this bike (they link to its page), newest first, then
 *  the season guide. Outside the loading step, so it is in the page from the
 *  start: links between the guides and the bikes help search engines. */
function RouteGuides({ lang, slug }: { lang: Locale; slug: string }) {
  const t = getMessages(lang).bike;
  const naming = POSTS.filter((p) => p.html.includes(`href="/bikes/${slug}"`));
  const general = POSTS.find((p) => p.path === ALL_BIKES_GUIDE);
  const guides = [...naming.filter((p) => p !== general), ...(general ? [general] : [])].slice(
    0,
    6,
  );
  if (guides.length === 0) return null;
  return (
    <section className={bike.guides}>
      <h2>{t.guidesTitle}</h2>
      {t.guidesNote && <p className={bike.small}>{t.guidesNote}</p>}
      <ul className={bike.guideList}>
        {guides.map((p) => (
          <li key={p.path}>
            <Link href={localize(lang, p.path)}>
              {p.cover && <Image src={p.cover} alt="" width={72} height={54} sizes="72px" />}
              <span>{titleIn(lang, p)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The French guide's title when the post has one. */
function titleIn(lang: Locale, post: { path: string; title: string }): string {
  if (lang !== "fr") return post.title;
  return FRENCH_GUIDES.find((g) => g.english === post.path)?.title ?? post.title;
}

/** "1 to 6 days" … "30 days or more": one row per tier the model has a price for. */
function tierRows(lang: Locale, model: PublicModel): [string, number][] {
  const t = getMessages(lang).bike;
  const tiers = pricedTiers(model);
  return tiers.map((tier, i) => {
    const next = tiers[i + 1];
    const label = next
      ? fill(t.tierRange, { from: tier.fromDays, to: next.fromDays - 1 })
      : fill(t.tierFrom, { from: tier.fromDays });
    return [label, tier.rate];
  });
}

// ─── Photos ───────────────────────────────────────────────────────────────

type Photo = {
  src: string;
  alt: string;
  blur?: string;
  width: number;
  height: number;
  /** The studio cut-out on white: shown whole, not cropped. */
  cutout?: boolean;
};

/**
 * The shop's own photos of the model (4:3, in the order of
 * scripts/brand/prepare-photos.cjs). The studio cut-out stays on the cards,
 * not here (owner, 2026-11-17); it only stands in for a model with no photos yet.
 */
function photosFor(slug: string, studioAlt: string): Photo[] {
  const gallery =
    (galleries as Record<string, { src: string; alt: string; blur: string }[]>)[slug] ?? [];
  if (gallery.length > 0) return gallery.map((p) => ({ ...p, width: 1200, height: 900 }));
  const src = studioPhoto(slug);
  return [
    src === PHOTO_PLACEHOLDER
      ? { src, alt: "", width: 95, height: 160, cutout: true }
      : { src, alt: studioAlt, width: 1200, height: 800, cutout: true },
  ];
}

function Photos({ lang, slug, name }: { lang: Locale; slug: string; name: string }) {
  const t = getMessages(lang).bike;
  const photos = photosFor(slug, fill(t.photoAlt, { name }));

  const slides = photos.map((p, i) => {
    const image = (
      <Image
        key={p.src}
        src={p.src}
        alt={p.alt}
        width={p.width}
        height={p.height}
        sizes="(max-width: 899px) 100vw, 600px"
        // The first photo is what the page opens on: fetched straight away.
        preload={i === 0}
        placeholder={p.blur ? "blur" : "empty"}
        blurDataURL={p.blur}
        className={p.cutout ? photoStyles.cutout : photoStyles.photo}
      />
    );
    // The fleet page's card photo grows into the first photo here.
    return i === 0 ? (
      <SharedElement key={p.src} name={`bike-${slug}`}>
        {image}
      </SharedElement>
    ) : (
      image
    );
  });

  const thumbs = photos.map((p) => (
    <Image
      key={p.src}
      src={p.src}
      alt=""
      width={p.width}
      height={p.height}
      sizes="88px"
      className={p.cutout ? photoStyles.thumbCutout : undefined}
    />
  ));

  return (
    <BikePhotos
      label={fill(t.photosLabel, { name })}
      slides={slides}
      thumbs={thumbs}
      photoOf={t.photoOf}
      showPhoto={t.showPhoto}
    />
  );
}

// ─── Quick facts ──────────────────────────────────────────────────────────

/** Engine size, gearbox, fuel tank and best use: only the ones we know. */
function QuickFacts({
  lang,
  facts,
  bestUse,
}: {
  lang: Locale;
  facts: BikeFacts;
  /** The bike's first "best for" tag, in the page's language. */
  bestUse?: string;
}) {
  const t = getMessages(lang).bike;
  const num = numberIn(lang);
  const items = [
    facts.engineCc && {
      icon: <EngineIcon />,
      label: t.factEngine,
      value: fill(t.engineCc, { cc: facts.engineCc }),
    },
    facts.gearbox && {
      icon: <GearboxIcon />,
      label: t.factGearbox,
      value: gearboxText(lang, facts.gearbox),
    },
    facts.fuelTankL && {
      icon: <TankIcon />,
      label: t.factTank,
      value: facts.rangeKm
        ? fill(t.tankRange, { l: num(facts.fuelTankL), km: num(facts.rangeKm) })
        : fill(t.litres, { l: num(facts.fuelTankL) }),
    },
    bestUse && { icon: <RouteIcon />, label: t.factBestUse, value: bestUse },
  ].filter((item) => !!item);
  if (items.length === 0) return null;

  return (
    <dl className={bike.facts} aria-label={t.factsLabel}>
      {items.map((item) => (
        <div key={item.label} className={bike.fact}>
          {item.icon}
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Specifications lower on the page: only the ones we know. */
function Specs({ lang, facts }: { lang: Locale; facts: BikeFacts }) {
  const t = getMessages(lang).bike;
  const num = numberIn(lang);
  const brakes = (b: NonNullable<BikeFacts["brakes"]>) => {
    const text =
      b.front === "disc" && b.rear === "disc"
        ? t.brakesDiscDisc
        : b.front === "disc"
          ? t.brakesDiscDrum
          : t.brakesDrumDrum;
    return b.abs ? fill(t.withAbs, { brakes: text }) : text;
  };
  const rows: [string, string | undefined][] = [
    [t.factEngine, facts.engineCc ? fill(t.engineCc, { cc: facts.engineCc }) : undefined],
    [t.factGearbox, facts.gearbox ? gearboxText(lang, facts.gearbox) : undefined],
    [t.specPower, facts.powerHp ? fill(t.hp, { hp: num(facts.powerHp) }) : undefined],
    [t.specWeight, facts.weightKg ? fill(t.kg, { kg: num(facts.weightKg) }) : undefined],
    [t.factTank, facts.fuelTankL ? fill(t.litres, { l: num(facts.fuelTankL) }) : undefined],
    [t.specRange, facts.rangeKm ? fill(t.rangeKm, { km: num(facts.rangeKm) }) : undefined],
    [t.specBrakes, facts.brakes ? brakes(facts.brakes) : undefined],
    [
      t.specClearance,
      facts.groundClearanceMm ? fill(t.mm, { mm: num(facts.groundClearanceMm) }) : undefined,
    ],
  ];
  const known = rows.filter((r): r is [string, string] => !!r[1]);
  // Engine and gearbox alone are already in the quick facts at the top.
  if (known.length <= 2) return null;

  return (
    <section>
      <h2>{t.specsTitle}</h2>
      <dl className={bike.specs}>
        {known.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function gearboxText(lang: Locale, g: NonNullable<BikeFacts["gearbox"]>): string {
  const t = getMessages(lang).bike;
  if (g.type === "automatic") return t.gearAutomatic;
  if (g.type === "semi-automatic")
    return g.speeds ? fill(t.gearSemiSpeeds, { n: g.speeds }) : t.gearSemi;
  return g.speeds ? fill(t.gearManualSpeeds, { n: g.speeds }) : t.gearManual;
}

/** Numbers written the local way (12.75 in English, 12,75 in French). */
const numberIn = (lang: Locale) => {
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  return (n: number) => format.format(n);
};

// Small line icons (decorative: the label beside each says what it is).
const iconProps = {
  viewBox: "0 0 24 24",
  "aria-hidden": true,
  className: bike.factIcon,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** A speedometer: engine size. */
function EngineIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3.5 18a9 9 0 1 1 17 0" />
      <path d="M12 14l4.5-4.5" />
      <circle cx="12" cy="14.5" r="1" />
    </svg>
  );
}

/** A gear-shift pattern: the gearbox. */
function GearboxIcon() {
  return (
    <svg {...iconProps}>
      <path d="M6 5v14M12 5v14M18 5v7H6" />
    </svg>
  );
}

/** A fuel pump: the fuel tank. */
function TankIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10" />
      <path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3" />
    </svg>
  );
}

/** A winding route: best use. */
function RouteIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M8.5 19H17a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8.5" />
    </svg>
  );
}

// ─── One-way fee ──────────────────────────────────────────────────────────

/** e.g. "One-way to Da Nang (7+ days) or Hanoi (12+ days): 1.600.000₫ extra." */
function oneWayLine(lang: Locale, fees: PublicModel["oneWayFees"]): string {
  const t = getMessages(lang).bike;
  const list = new Intl.ListFormat(lang, { type: "disjunction" });
  // Usually one fee for every destination; if not, one sentence per fee.
  const byFee = new Map<number, typeof fees>();
  for (const f of [...fees].sort((a, b) => a.minDays - b.minDays)) {
    byFee.set(f.fee, [...(byFee.get(f.fee) ?? []), f]);
  }
  return [...byFee]
    .map(([fee, group]) =>
      fill(t.oneWayLine, {
        places: list.format(
          group.map((f) =>
            fill(t.oneWayPlace, { city: cityName(lang, f.toCity), days: f.minDays }),
          ),
        ),
        fee: formatVnd(fee),
      }),
    )
    .join(" ");
}
