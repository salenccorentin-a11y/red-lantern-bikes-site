"use client";

// The booking card on a bike's page: how many days, where the bike is left,
// and what the trip costs, with one button that carries the choice to the
// booking page (/book?model=…&dropoff=…&days=…). Same calculator as a real
// booking (src/lib/pricing.ts). On a page shared by two models (NVX125/155)
// the engine is chosen here too.
//
// Phones also get a bar at the bottom of the screen: "from" the lowest price
// per day (owner, 2026-11-22) until the visitor sets a trip, then its total.

import Link from "next/link";
import { useId, useState } from "react";
import { fill, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { localize } from "@/i18n/paths";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import { pricedTiers, type RateCard } from "@/lib/pricing";
import { clampDays, estimateTrip, MAX_PLANNED_DAYS } from "@/lib/trip-estimate";
import { EngineChoice } from "./EngineChoice";
import { AnimatedNumber } from "./motion/AnimatedNumber";
import { WhatsAppLink } from "./WhatsAppLink";
import ui from "./ui.module.css";
import styles from "./BikeBookingCard.module.css";

/** Two weeks: long enough for either one-way trip. */
const FIRST_DAYS = 14;

type OneWayCity = Exclude<keyof Messages["common"]["city"], "SAIGON">;

export type CardModel = {
  slug: string;
  name: string;
  rates: RateCard;
  /** One-way drop-offs, nearest first; empty when the model has none. */
  oneWay: { city: OneWayCity; fee: number; minDays: number }[];
};

export type CardText = Pick<
  Messages["bike"],
  | "howLong"
  | "dayLess"
  | "dayMore"
  | "pricePerDay"
  | "tierRange"
  | "tierFrom"
  | "minDays"
  | "sameAs"
  | "chooseDates"
  | "bookThis"
  | "barFrom"
  | "chooseEngine"
  | "whatsappMessage"
> &
  Pick<Messages["book"], "rental" | "oneWayFee" | "total" | "savingYes"> &
  Pick<Messages["common"], "aDay" | "day" | "days" | "city" | "askWhatsApp"> &
  Pick<Messages["home"], "dropoffQuestion">;

export function BikeBookingCard({
  lang,
  models,
  usdToVndRate,
  depositNote,
  t,
}: {
  lang: Locale;
  /** One model, or one per engine on a shared page. */
  models: CardModel[];
  usdToVndRate: number;
  depositNote: string;
  t: CardText;
}) {
  const [slug, setSlug] = useState(models[0].slug);
  const [wantedDays, setWantedDays] = useState(FIRST_DAYS);
  const [city, setCity] = useState<OneWayCity | null>(null);
  // Whether the visitor has set a trip: until then the phone bar shows "from".
  const [chosen, setChosen] = useState(false);
  const id = useId();

  const model = models.find((m) => m.slug === slug) ?? models[0];
  const oneWay = model.oneWay.find((o) => o.city === city) ?? null;
  const trip = estimateTrip(model.rates, wantedDays, oneWay);
  const tiers = pricedTiers(model.rates);
  const daysLabel = (n: number) => fill(n === 1 ? t.day : t.days, { n });
  const usd = (vnd: number) => formatUsdApprox(vnd, usdToVndRate);

  const book = localize(lang, "/book");
  const tripHref = `${book}?model=${model.slug}${oneWay ? `&dropoff=${oneWay.city}` : ""}&days=${trip.days}`;

  function chooseDays(days: number) {
    setWantedDays(clampDays(days, oneWay?.minDays));
    setChosen(true);
  }

  function chooseCity(next: OneWayCity | null) {
    const minDays = model.oneWay.find((o) => o.city === next)?.minDays;
    setCity(next);
    // Hanoi needs 12 days: the counter goes up with it, and stays there.
    setWantedDays((days) => clampDays(days, minDays));
    setChosen(true);
  }

  return (
    <div className={styles.card}>
      {models.length > 1 && (
        <EngineChoice
          legend={t.chooseEngine}
          options={models.map((m) => ({
            slug: m.slug,
            // "Yamaha NVX155" → "NVX155": the brand is in the title.
            label: m.name.replace(/^\S+\s+/, ""),
            detail: `${formatVnd(m.rates.dailyRate)} ${t.aDay}`,
          }))}
          chosen={model.slug}
          onChoose={setSlug}
        />
      )}

      <div role="group" aria-labelledby={`${id}-days`}>
        <div className={styles.daysRow}>
          <p id={`${id}-days`} className={styles.question}>
            {t.howLong}
          </p>
          <div className={styles.counter}>
            <button
              type="button"
              aria-label={t.dayLess}
              disabled={trip.days <= (oneWay?.minDays ?? 1)}
              onClick={() => chooseDays(trip.days - 1)}
            >
              <StepIcon />
            </button>
            <output htmlFor={`${id}-range`} className={styles.count}>
              {daysLabel(trip.days)}
            </output>
            <button
              type="button"
              aria-label={t.dayMore}
              disabled={trip.days >= MAX_PLANNED_DAYS}
              onClick={() => chooseDays(trip.days + 1)}
            >
              <StepIcon plus />
            </button>
          </div>
        </div>
        <input
          id={`${id}-range`}
          type="range"
          className={styles.range}
          min={1}
          max={MAX_PLANNED_DAYS}
          value={trip.days}
          aria-label={t.howLong}
          aria-valuetext={daysLabel(trip.days)}
          onChange={(e) => chooseDays(e.target.valueAsNumber)}
          style={
            {
              "--filled": `${((trip.days - 1) / (MAX_PLANNED_DAYS - 1)) * 100}%`,
            } as React.CSSProperties
          }
        />

        <p className={styles.tiersTitle}>{t.pricePerDay}</p>
        <ul className={styles.tiers}>
          {tiers.map((tier, i) => {
            const next = tiers[i + 1];
            const range = next
              ? fill(t.tierRange, { from: tier.fromDays, to: next.fromDays - 1 })
              : fill(t.tierFrom, { from: tier.fromDays });
            return (
              <li key={tier.tier}>
                <button
                  type="button"
                  className={styles.tier}
                  aria-pressed={i === trip.tierIndex}
                  onClick={() => chooseDays(tier.fromDays)}
                >
                  <span
                    className={styles.bar}
                    style={{ height: Math.round((44 * tier.rate) / tiers[0].rate) }}
                  />
                  <span aria-hidden="true" className={styles.tierPrice}>
                    {formatVnd(tier.rate).replace(/\.000₫$/, "k")}
                  </span>
                  <span aria-hidden="true" className={styles.tierDays}>
                    {next ? `${tier.fromDays}–${next.fromDays - 1}` : `${tier.fromDays}+`}
                  </span>
                  <span className={styles.srOnly}>
                    {range}: {formatVnd(tier.rate)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {model.oneWay.length > 0 && (
        <fieldset className={styles.cities}>
          <legend className={styles.question}>{t.dropoffQuestion}</legend>
          <div className={styles.cityRow}>
            {[null, ...model.oneWay].map((o) => (
              <label key={o?.city ?? "SAIGON"} className={styles.city}>
                <input
                  type="radio"
                  name={`${id}-city`}
                  checked={oneWay?.city === o?.city}
                  onChange={() => chooseCity(o?.city ?? null)}
                />
                <span>
                  {t.city[o?.city ?? "SAIGON"]}
                  {o && <small>{fill(t.minDays, { n: o.minDays })}</small>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className={styles.sum}>
        <p className={styles.line}>
          <span>
            {trip.sameAsDays
              ? fill(t.rental, { days: daysLabel(trip.days) })
              : `${daysLabel(trip.days)} × ${formatVnd(trip.dailyRate)}`}
          </span>
          <span>{formatVnd(trip.rentalVnd)}</span>
        </p>
        {oneWay && (
          <p className={styles.line}>
            <span>{t.oneWayFee}</span>
            <span>{formatVnd(trip.oneWayFeeVnd)}</span>
          </p>
        )}
        <p className={styles.total} aria-live="polite" aria-atomic="true">
          <span>{t.total}</span>
          <span className={styles.totalPrice}>
            <AnimatedNumber value={trip.totalVnd} format={formatVnd} />{" "}
            <small>{usd(trip.totalVnd)}</small>
          </span>
        </p>
        {/* Always there, so the button below never moves. */}
        <p className={styles.note}>
          {trip.sameAsDays
            ? fill(t.sameAs, { days: daysLabel(trip.sameAsDays) })
            : trip.savingVnd > 0
              ? fill(t.savingYes, { saving: formatVnd(trip.savingVnd) })
              : " "}
        </p>
      </div>

      <Link
        href={tripHref}
        className={`${ui.primary} ${styles.book}`}
        data-umami-event="Bike page: choose dates and book"
      >
        {t.chooseDates}
      </Link>
      <p className={styles.deposit}>{depositNote}</p>
      <p className={styles.ask}>
        <WhatsAppLink
          variant="link"
          label={t.askWhatsApp}
          message={fill(t.whatsappMessage, { name: model.name })}
        />
      </p>

      <div className={styles.phoneBar} data-bottom-bar="bike">
        <p className={styles.phonePrice}>
          {chosen ? (
            <>
              {daysLabel(trip.days)}
              {oneWay && `, ${t.city[oneWay.city]}`}
              <b>{formatVnd(trip.totalVnd)}</b>
            </>
          ) : (
            <BarFrom text={t.barFrom} price={Math.min(...tiers.map((tier) => tier.rate))} />
          )}
        </p>
        <Link href={chosen ? tripHref : `${book}?model=${model.slug}`} className={styles.phoneBook}>
          {t.bookThis}
        </Link>
      </div>
    </div>
  );
}

/** "from 305.000₫ a day": the price and "a day" stay together on one line. */
function BarFrom({ text, price }: { text: string; price: number }) {
  const [before, after = ""] = text.split("{price}");
  return (
    <>
      {before}
      <span className={styles.nowrap}>
        <b className={styles.inline}>{formatVnd(price)}</b>
        {after}
      </span>
    </>
  );
}

function StepIcon({ plus = false }: { plus?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d={plus ? "M5 12h14M12 5v14" : "M5 12h14"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
