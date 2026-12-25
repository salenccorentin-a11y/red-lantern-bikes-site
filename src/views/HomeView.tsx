// The home page, in any language (English at /, French at /fr, Korean at /ko).

import type { Metadata } from "next";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import pageStyles from "@/app/(en)/(public)/page.module.css";
import { BikeCard } from "@/components/BikeCard";
import { BlogList } from "@/components/BlogList";
import cardStyles from "@/components/BikeCard.module.css";
import { GoogleReviews } from "@/components/GoogleReviews";
import { LocalBusinessData } from "@/components/LocalBusinessData";
import { BlurHeading } from "@/components/motion/BlurHeading";
import { Reveal } from "@/components/motion/Reveal";
import { OneWayTrips } from "@/components/oneway/OneWayTrips";
import { PhoneBookButton } from "@/components/PhoneBookButton";
import { PriceTable } from "@/components/PriceTable";
import { RentingQuestions } from "@/components/RentingQuestions";
import { RiderWall } from "@/components/RiderWall";
import { ShopMap } from "@/components/ShopMap";
import { WebSiteData } from "@/components/StructuredData";
import ui from "@/components/ui.module.css";
import { POSTS } from "@/content/blog";
import { FRENCH_GUIDES } from "@/content/blog/fr";
import { ADDRESS_LINE, BUSINESS } from "@/content/business";
import { rentingFor } from "@/content/renting";
import { getMessages, includedFor } from "@/i18n";
import { fill, type Locale } from "@/i18n/config";
import { languageAlternates, localize } from "@/i18n/paths";
import { db } from "@/lib/db";
import { getSettings } from "@/server/availability";
import { listModels, onePerPage } from "@/server/fleet";
import karstRoad from "../../public/photos/karst-road.webp";
import karstRoadPhone from "../../public/photos/karst-road-phone.webp";
import gameRider from "../../public/choose-your-bike/rider.png";
import { shareMetadata } from "@/seo/share";

const styles = pageStyles;

export function homeMetadata(lang: Locale): Metadata {
  const t = getMessages(lang).home;
  return {
    // English title and description kept from the old site, which ranks for them.
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: languageAlternates(lang, "/"),
    ...shareMetadata({ lang, path: "/" }),
  };
}

const FEATURED = ["wave-alpha-110", "honda-xr150", "honda-cb150x", "kawasaki-versys-x300"];

/** Guides for someone planning a trip, in this order. Links from the home page
 *  also help Google find them (the last two had 3 and 4 links on the site). */
const HOME_GUIDES = [
  "ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3",
  "vietnam-motorbike-itinerary",
  "riding-a-motorbike-in-vietnam-tips",
];

/** The guides above; in French, the French version when there is one. */
function homeGuides(lang: Locale) {
  return HOME_GUIDES.flatMap((slug) => POSTS.filter((p) => p.postSlug === slug)).map(
    (post) => (lang === "fr" && FRENCH_GUIDES.find((g) => g.english === post.path)) || post,
  );
}

export function HomeView({ lang }: { lang: Locale }) {
  const m = getMessages(lang);
  const t = m.home;
  const renting = rentingFor(lang);
  const to = (href: string) => localize(lang, href);

  return (
    <main>
      <LocalBusinessData />
      <WebSiteData lang={lang} />

      {/* The whole road photo behind the words, and a booking bar in the
          middle: pick where you leave the bike and go straight to booking. */}
      <section className={styles.hero}>
        <div className={styles.heroMedia}>
          <HeroPhoto alt={t.heroAlt} />
        </div>
        <div className={styles.heroInner}>
          <BlurHeading text={t.title} className={styles.heroTitle} />
          <p className={styles.lead}>{t.lead}</p>
          <form className={styles.heroBar} action={to("/book")} method="get" data-book-top>
            <label className={styles.heroField}>
              <span className={styles.heroLabel}>{t.dropoffQuestion}</span>
              <select name="dropoff" defaultValue="SAIGON">
                <option value="SAIGON">{m.common.dropoffReturn}</option>
                <option value="DA_NANG">
                  {fill(m.common.dropoffOneWay, { city: m.common.city.DA_NANG })}
                </option>
                <option value="HANOI">
                  {fill(m.common.dropoffOneWay, { city: m.common.city.HANOI })}
                </option>
              </select>
            </label>
            <button type="submit" className={ui.primary}>
              {m.common.bookABike}
            </button>
          </form>
          {/* The game is in English only for now (owner, 2026-12-23). */}
          {lang === "en" && (
            <Link
              href="/choose-your-bike"
              className={styles.heroGame}
              data-umami-event="Bike game: from home hero"
            >
              <Image src={gameRider} alt="" unoptimized className={styles.heroGameRider} />
              <span>
                <strong>Which bike is right for you?</strong>
                <span>Play our 30-second game</span>
              </span>
            </Link>
          )}
          <ul className={styles.trust}>
            <li>
              <StarIcon /> {fill(t.trustRating, { rating: BUSINESS.googleRating })}
            </li>
            <li>
              <HelmetIcon /> {t.trustGear}
            </li>
            <li>
              <WrenchIcon /> {t.trustHelp}
            </li>
          </ul>
          <Link href={to("/one-way")} className={styles.heroLink}>
            {t.seeOneWay}
          </Link>
        </div>
      </section>

      <OneWayTrips lang={lang} title={t.oneWayTitle} intro={t.oneWayIntro} />

      {/* Straight after the route: the bikes, then what riders say. */}
      <section className={`${ui.section} ${ui.sectionMist}`}>
        <div className={ui.container}>
          <Reveal blur={6}>
            <h2 className={ui.sectionTitle}>{t.popularTitle}</h2>
            <p className={ui.sectionIntro}>{t.popularIntro}</p>
          </Reveal>
          <Suspense
            fallback={
              <div className={renting ? styles.pricesPlaceholder : styles.bikesPlaceholder} />
            }
          >
            <FeaturedBikes lang={lang} />
          </Suspense>
          <p className={styles.after}>
            <Link href={to("/bikes")} className={ui.ghostLight}>
              {t.seeAllBikes}
            </Link>
          </p>
        </div>
      </section>

      <section className={ui.section}>
        <div className={ui.container}>
          <Reveal blur={6}>
            <h2 className={ui.sectionTitle}>{t.ridersTitle}</h2>
            <p className={ui.sectionIntro}>
              {fill(t.ridersIntro, { rating: BUSINESS.googleRating })}
            </p>
          </Reveal>
          <RiderWall alt={t.ridersAlt} strip />
          <GoogleReviews lang={lang} compact />
        </div>
      </section>

      <section className={`${ui.section} ${ui.sectionMist}`}>
        <div className={`${ui.container} ${styles.split}`}>
          <div>
            <h2 className={styles.splitTitle}>{m.common.included}</h2>
            <ul className={styles.ticks}>
              {includedFor(lang).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={styles.splitTitle}>{t.howTitle}</h2>
            <ol className={styles.steps}>
              {t.steps.map((step) => (
                <li key={step.strong}>
                  <b>{step.strong}</b> {step.rest}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* For backpackers weighing up buying a bike in Saigon and selling it in
          Hanoi. It comes after what is included and how booking works. */}
      <section className={ui.section}>
        <div className={ui.container}>
          <Reveal blur={6}>
            <h2 className={ui.sectionTitle}>{t.whyRentTitle}</h2>
            <p className={ui.sectionIntro}>{t.whyRentIntro}</p>
          </Reveal>
          <Reveal as="ul" className={styles.whyRent} stagger={0.1}>
            {t.whyRent.map((point) => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p>{point.text}</p>
              </li>
            ))}
          </Reveal>
          <p className={styles.after}>
            <Link href={to("/one-way")} className={ui.ghostLight}>
              {t.seeOneWay}
            </Link>
          </p>
        </div>
      </section>

      <section className={`${ui.section} ${ui.sectionMist}`}>
        <div className={ui.container}>
          <Reveal blur={6}>
            <h2 className={`${ui.sectionTitle} ${styles.guidesTitle}`}>{m.footer.guides}</h2>
          </Reveal>
          <BlogList titleAs="h3" lang={lang} posts={homeGuides(lang)} />
          <p className={styles.after}>
            <Link href={to("/blog")} className={ui.ghostLight}>
              {t.seeAllGuides}
            </Link>
          </p>
        </div>
      </section>

      {/* What people ask before renting in the city; the FAQ has the rest. */}
      {renting && (
        <section className={ui.section}>
          <div className={ui.container}>
            <h2 className={`${ui.sectionTitle} ${styles.wideTitle}`}>{renting.title}</h2>
            <Suspense fallback={<div className={styles.questionsPlaceholder} />}>
              <HomeQuestions lang={lang} />
            </Suspense>
            <p className={styles.after}>
              <Link href={to("/faq")} className={ui.ghostLight}>
                {renting.moreAnswers}
              </Link>
            </p>
          </div>
        </section>
      )}

      <section className={renting ? `${ui.section} ${ui.sectionMist}` : ui.section}>
        {/* Where the shop is: just the map, and the way to meet the team. */}
        <div className={`${ui.container} ${styles.visit}`}>
          <h2 className={styles.splitTitle}>{t.teamTitle}</h2>
          <ShopMap
            title={fill(m.common.shopMap, { address: ADDRESS_LINE })}
            className={styles.visitMap}
          />
          <p className={styles.visitFoot}>
            <Link href="/about" className={ui.link}>
              {t.meetTeam}
            </Link>
          </p>
        </div>
      </section>

      <PhoneBookButton href={to("/book")} label={m.common.bookABike} />
    </main>
  );
}

// Where the hero switches from the tall phone crop to the whole photo.
const WIDE = "(min-width: 900px)";

/**
 * The hero photo, behind the text at every size: a tall crop on phones
 * (public/photos/karst-road-phone.webp, cut from karst-road.webp with its
 * bottom faded to night), the whole photo on wider screens. Both are preloaded at high priority, each only
 * on the screens that show it, so on a phone it is the first thing painted
 * (its blurred version comes with the page itself).
 */
function HeroPhoto({ alt }: { alt: string }) {
  const common = {
    alt,
    fill: true,
    placeholder: "blur",
    fetchPriority: "high",
    loading: "eager",
  } as const;
  // Full width on wide screens too: the photo runs behind the text.
  const wide = getImageProps({ ...common, src: karstRoad, sizes: "100vw" }).props;
  // The tall phone crop has more pixels than the wide photo: a lighter quality
  // keeps its download about the same as before.
  const phone = getImageProps({
    ...common,
    src: karstRoadPhone,
    sizes: "100vw",
    quality: 60,
  }).props;
  return (
    <>
      <link
        rel="preload"
        as="image"
        imageSrcSet={phone.srcSet}
        imageSizes={phone.sizes}
        media="(max-width: 899px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        imageSrcSet={wide.srcSet}
        imageSizes={wide.sizes}
        media={WIDE}
        fetchPriority="high"
      />
      <picture>
        <source media={WIDE} srcSet={wide.srcSet} sizes={wide.sizes} />
        {/* A <picture> needs a plain <img>; getImageProps gives it the same
            srcset, sizes and blur placeholder next/image would. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text -- the alt text is in {...phone} */}
        <img {...phone} className={styles.heroPhoto} />
      </picture>
    </>
  );
}

// Small line icons for the three trust points (hidden from screen readers:
// the text beside each says it all).

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.trustIcon}>
      <path
        fill="currentColor"
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"
      />
    </svg>
  );
}

function HelmetIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.trustIcon}>
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M3.5 17c0-6.2 4-10.5 9-10.5s8 3.6 8 8V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
        <path d="M12 10.5h8.2M12 10.5v4h8.5" />
      </g>
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.trustIcon}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"
      />
    </svg>
  );
}

async function FeaturedBikes({ lang }: { lang: Locale }) {
  // Prices are edited by staff, so read them for each visit.
  await connection();
  const [models, settings] = await Promise.all([listModels(db), getSettings(db)]);
  const featured = FEATURED.flatMap((slug) => onePerPage(models).filter((m) => m.slug === slug));
  const renting = rentingFor(lang);
  return (
    <>
      <Reveal className={cardStyles.grid} stagger={0.08}>
        {featured.map((m) => (
          <BikeCard key={m.slug} model={m} usdRate={settings.usdToVndRate} lang={lang} />
        ))}
      </Reveal>
      {renting && (
        <div id="prices" className={styles.prices}>
          <h2 className={`${ui.sectionTitle} ${styles.wideTitle}`}>{renting.prices.title}</h2>
          <p className={ui.sectionIntro}>{renting.prices.note}</p>
          <PriceTable
            short
            models={models}
            usdRate={settings.usdToVndRate}
            lang={lang}
            title={renting.prices.title}
          />
        </div>
      )}
    </>
  );
}

async function HomeQuestions({ lang }: { lang: Locale }) {
  const text = rentingFor(lang);
  if (!text) return null;
  await connection();
  const [models, settings] = await Promise.all([listModels(db), getSettings(db)]);
  return <RentingQuestions text={text} models={models} settings={settings} lang={lang} />;
}
