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
import { BikeBookingCard } from "@/components/BikeBookingCard";
import { BikeCard } from "@/components/BikeCard";
import { BikePhotos } from "@/components/BikePhotos";
import photoStyles from "@/components/BikePhotos.module.css";
import { SharedElement } from "@/components/motion/SharedElement";
import { BreadcrumbData } from "@/components/StructuredData";
import ui from "@/components/ui.module.css";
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
import { formatVnd } from "@/lib/money";
import { getSettings } from "@/server/availability";
import { PHOTO_PLACEHOLDER, studioPhoto } from "@/server/bike-photo";
import { listModels, onePerPage, otherBikes, type PublicModel } from "@/server/fleet";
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

/** Type of bike for the first paint; the page then shows the one from the fleet list. */
const MODEL_KIND: Record<string, string> = Object.fromEntries(
  BIKE_MODELS.map((m) => [m.slug, m.kind]),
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
  const content = bikeContent(lang, slug) ?? (added ? modelContent(lang, added) : undefined);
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
      <div className={`${styles.page} ${bike.page}`}>
        <Link href={localize(lang, "/bikes")} className={`${styles.back} ${bike.back}`}>
          {t.allBikes}
        </Link>
        {/* Wider screens: reading on the left, the booking card on the right,
            in view all the way down. Phones: photos, name, card, the rest. */}
        <article className={`${bike.layout} ${SHARED_PAGES[slug] ? bike.variants : ""}`}>
          <div className={bike.title}>
            <Suspense
              fallback={<Title name={name} kind={kindLabel(lang, MODEL_KIND[slug] ?? "")} />}
            >
              <LiveTitle lang={lang} slug={slug} />
            </Suspense>
          </div>
          {/* Outside the loading step, so the photos are there the moment
              the page opens and the card's photo can grow into the first. */}
          <div className={bike.photos}>
            <Photos lang={lang} slug={slug} name={name} />
          </div>
          {content && (
            <div className={bike.intro}>
              <p className={bike.description}>{content.description}</p>
              {content.bestFor.length > 0 && (
                <ul className={bike.tags} aria-label={t.goodFor}>
                  {content.bestFor.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className={bike.cardColumn}>
            <div className={bike.sticky}>
              <Suspense fallback={<div className={bike.cardLoading} />}>
                <Booking lang={lang} slug={slug} />
              </Suspense>
            </div>
          </div>
          <div className={bike.more}>
            <Suspense fallback={null}>
              <BikeMore lang={lang} slug={slug} />
            </Suspense>
            <WorkshopGuide lang={lang} slug={slug} name={name} />
            <RouteGuides lang={lang} slug={slug} />
          </div>
        </article>
      </div>
      <Suspense fallback={null}>
        <OtherBikes lang={lang} slug={slug} />
      </Suspense>
    </main>
  );
}

// Prices and fleet numbers are edited by staff, so they're read on each
// visit. cache() lets the parts below share one database read.
// A shared page (NVX125/155) has one "variant" per model on sale, in the
// order of SHARED_PAGES; any other page has just its own model.
const loadBike = cache(async (slug: string) => {
  await connection();
  const [models, settings] = await Promise.all([listModels(db), getSettings(db)]);
  const slugs = SHARED_PAGES[slug]?.slugs ?? [slug];
  const variants = slugs.flatMap((s) => models.filter((m) => m.slug === s));
  if (variants.length === 0) notFound();
  return { model: variants[0], variants, models, settings };
});

function Title({ name, kind }: { name: string; kind: string }) {
  return (
    <>
      <h1 className={bike.name}>{name}</h1>
      <p className={bike.kind}>{kind}</p>
    </>
  );
}

async function LiveTitle({ lang, slug }: { lang: Locale; slug: string }) {
  const { model, variants } = await loadBike(slug);
  return (
    <Title
      name={variants.length > 1 ? SHARED_PAGES[slug].name : model.name}
      kind={kindLabel(lang, model.kind)}
    />
  );
}

/** One-way drop-offs, nearest first. */
const oneWayOf = (model: PublicModel) =>
  [...model.oneWayFees].sort((a, b) => a.minDays - b.minDays);

/** The booking card: this model, or one choice per engine on a shared page. */
async function Booking({ lang, slug }: { lang: Locale; slug: string }) {
  const { variants, settings } = await loadBike(slug);
  const m = getMessages(lang);
  return (
    <BikeBookingCard
      lang={lang}
      usdToVndRate={settings.usdToVndRate}
      depositNote={fill(m.bike.depositNote, { deposit: formatVnd(settings.depositVnd) })}
      models={variants.map((v) => ({
        slug: v.slug,
        name: v.name,
        rates: {
          dailyRate: v.dailyRate,
          weeklyRate: v.weeklyRate,
          threeWeekRate: v.threeWeekRate,
          monthlyRate: v.monthlyRate,
          fortyFiveDayRate: v.fortyFiveDayRate,
        },
        oneWay: oneWayOf(v).flatMap(({ toCity, fee, minDays }) =>
          toCity === "SAIGON" ? [] : [{ city: toCity, fee, minDays }],
        ),
      }))}
      // Only the words the card uses, so browsers don't get the whole list.
      t={{
        howLong: m.bike.howLong,
        dayLess: m.bike.dayLess,
        dayMore: m.bike.dayMore,
        pricePerDay: m.bike.pricePerDay,
        tierRange: m.bike.tierRange,
        tierFrom: m.bike.tierFrom,
        minDays: m.bike.minDays,
        sameAs: m.bike.sameAs,
        chooseDates: m.bike.chooseDates,
        bookThis: m.bike.bookThis,
        barFrom: m.bike.barFrom,
        chooseEngine: m.bike.chooseEngine,
        whatsappMessage: m.bike.whatsappMessage,
        rental: m.book.rental,
        oneWayFee: m.book.oneWayFee,
        total: m.book.total,
        savingYes: m.book.savingYes,
        aDay: m.common.aDay,
        day: m.common.day,
        days: m.common.days,
        city: m.common.city,
        askWhatsApp: m.common.askWhatsApp,
        dropoffQuestion: m.home.dropoffQuestion,
      }}
    />
  );
}

async function BikeMore({ lang, slug }: { lang: Locale; slug: string }) {
  const { model, variants } = await loadBike(slug);
  const t = getMessages(lang).bike;
  // A shared page counts the bikes of all its engines.
  const units = variants.reduce((n, v) => n + v.units, 0);
  const oneWay = oneWayOf(model);

  return (
    <>
      <section className={bike.section}>
        <h2>{t.specsTitle}</h2>
        {/* On a shared page each engine has its own list; CSS shows the one of
            the engine checked in the booking card (.variants). */}
        {variants.map((v, i) => (
          <div key={v.slug} data-panel={i}>
            <Specs lang={lang} facts={bikeFacts(v.slug)} />
          </div>
        ))}
        <p className={bike.small}>{units === 1 ? t.unitsOne : fill(t.unitsMany, { n: units })}</p>
      </section>

      <section className={bike.section}>
        <h2>{t.included}</h2>
        <ul className={bike.included}>
          {includedFor(lang).map((item) => (
            <li key={item}>
              <TickIcon />
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* The shop's choice: the permit wording only on 150cc and bigger
          bikes, the same for all of them; nothing on the small ones. */}
      {LICENCE_ON_PAGE.includes(slug) && (
        <section className={bike.section}>
          <h2>{t.licence}</h2>
          <p className={bike.licence}>{licenceText(lang, "IDP_OR_A1")}</p>
        </section>
      )}

      {oneWay.length > 0 && <OneWayBand lang={lang} oneWay={oneWay} />}
    </>
  );
}

/** The one-way trip as the site's route line: pick-up, then each drop-off. */
function OneWayBand({ lang, oneWay }: { lang: Locale; oneWay: PublicModel["oneWayFees"] }) {
  const m = getMessages(lang);
  const t = m.bike;
  // Usually one fee for every destination; if not, each stop shows its own.
  const sameFee = oneWay.every((o) => o.fee === oneWay[0].fee);
  const cities = new Intl.ListFormat(lang, { type: "disjunction" }).format(
    oneWay.map((o) => cityName(lang, o.toCity)),
  );
  return (
    <section className={`${bike.section} ${bike.route}`}>
      <h2>{fill(t.oneWayTitle, { cities })}</h2>
      {sameFee && <p>{fill(t.oneWayOnce, { fee: formatVnd(oneWay[0].fee) })}</p>}
      <ol className={bike.stops}>
        <li>
          <b>{cityName(lang, "SAIGON")}</b>
          <span>{t.pickUpShort}</span>
        </li>
        {oneWay.map((o) => (
          <li key={o.toCity}>
            <b>{cityName(lang, o.toCity)}</b>
            <span>{fill(t.minDays, { n: o.minDays })}</span>
            {!sameFee && <span>{formatVnd(o.fee)}</span>}
          </li>
        ))}
      </ol>
      <Link href={localize(lang, "/one-way")} className={bike.routeLink}>
        {m.home.seeOneWay}
      </Link>
    </section>
  );
}

/** Three other bikes, for someone who isn't sure yet. */
async function OtherBikes({ lang, slug }: { lang: Locale; slug: string }) {
  const { models, settings } = await loadBike(slug);
  const others = otherBikes(onePerPage(models), slug);
  if (others.length === 0) return null;
  return (
    <section className={bike.others}>
      <div className={ui.container}>
        <h2>{getMessages(lang).bike.otherBikes}</h2>
        <div className={bike.othersGrid}>
          {others.map((model) => (
            <BikeCard
              key={model.slug}
              model={model}
              usdRate={settings.usdToVndRate}
              lang={lang}
              rowOnPhones
            />
          ))}
        </div>
      </div>
    </section>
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
          sizes="(max-width: 559px) 40vw, 240px"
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
        // Wider screens: the first is big, the others are the small ones under it.
        sizes={`(max-width: 899px) 100vw, ${i === 0 ? 720 : photos.length > 4 ? 180 : 350}px`}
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

  return (
    <BikePhotos
      label={fill(t.photosLabel, { name })}
      slides={slides}
      photos={photos.map(({ src, alt, width, height }) => ({ src, alt, width, height }))}
      photoOf={t.photoOf}
      showPhoto={t.showPhoto}
      seeAll={fill(t.seeAllPhotos, { n: photos.length })}
      close={t.closePhotos}
    />
  );
}

// ─── Specifications ───────────────────────────────────────────────────────

/** Only the ones we know: a missing value is not shown. */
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
  if (known.length === 0) return null;

  return (
    <dl className={bike.specs} data-count={known.length}>
      {known.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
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

/** The round tick of the home page's "Included" list (decorative). */
function TickIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={bike.tick}>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12.5l2.7 2.7L16 9.8" />
    </svg>
  );
}
