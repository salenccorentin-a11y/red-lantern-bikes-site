"use client";

// The booking page: where, when, which bike, extras, contact details, reserve.
// Prices shown here use the same calculator as the server (src/lib/pricing.ts)
// so they update instantly, but the server recalculates them when the customer
// reserves; nothing price-related is sent from the browser.

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { fill, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { MAX_BIKES_ONLINE, NOT_CHOSEN, bikeList, parseAlso } from "@/lib/bike-list";
import { shiftDay, tripDays } from "@/lib/date-range";
import { formatDateRange, formatDisplayDate } from "@/lib/dates";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import {
  pricedTiers,
  WEEKLY_FROM_DAYS,
  addOnUnitPrice,
  quote,
  savingVsDaily,
  type AddOnChoice,
} from "@/lib/pricing";
import { parsePlannedDays } from "@/lib/trip-estimate";
import type { Catalog, CatalogAddOn, CatalogModel, OneWayCity } from "@/server/catalog";
import { createOnlineBooking, type BookingFormState } from "./actions";
import { DateRangePicker } from "./DateRangePicker";
import styles from "./book.module.css";

type Dropoff = "SAIGON" | OneWayCity;

/** One bike of the request: the model chosen, and its extras (how many of each, by id). */
type Slot = { modelId: string | null; quantities: Record<string, number> };

type Availability =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ready"; counts: Record<string, number> }
  | { state: "error" };

export function BookingForm(props: {
  catalog: Catalog;
  today: string;
  initialModelId?: string | null;
  /** The other bikes in the address (?also=), one per bike; null if not chosen yet. */
  initialAlso?: (string | null)[];
  initialDropoff?: Dropoff;
  /** Dates from the address (?start=&end=), already checked by the page. */
  initialStart?: string;
  initialEnd?: string;
  /** The FAQ answer on cancelling, in this language. */
  cancelHref: string;
  /** The page's language, and its wording (passed in so browsers get one language). */
  lang: Locale;
  t: Messages["book"];
  common: Messages["common"];
}) {
  const { catalog, today, lang, t, common } = props;
  const cityLabel = (city: OneWayCity) => common.city[city];
  const dropoffLabel = (city: Dropoff) =>
    city === "SAIGON"
      ? common.dropoffReturn
      : fill(common.dropoffOneWay, { city: cityLabel(city) });
  const daysLabel = (n: number) => fill(n === 1 ? common.day : common.days, { n });
  const date = (iso: string) => formatDisplayDate(iso, lang);
  const contactHref = lang === "en" ? "/contact?about=reverse" : `/${lang}/contact?about=reverse`;
  const [dropoff, setDropoff] = useState<Dropoff>(props.initialDropoff ?? "SAIGON");
  const [startDate, setStartDate] = useState(props.initialStart ?? "");
  const [endDate, setEndDate] = useState(props.initialEnd ?? "");
  // Most requests have one bike; friends travelling together add more.
  const [slots, setSlots] = useState<Slot[]>(() =>
    [props.initialModelId ?? null, ...(props.initialAlso ?? [])].map((modelId) => ({
      modelId,
      quantities: {},
    })),
  );
  // The bike the list of models is choosing for.
  const [activeSlot, setActiveSlot] = useState(0);
  const active = Math.min(activeSlot, slots.length - 1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [acceptDeposit, setAcceptDeposit] = useState(false);
  // Last availability answer from the server, tagged with the trip it was for.
  const [fetched, setFetched] = useState<{ key: string; counts: Record<string, number> | null }>();
  // Bumped to re-check availability, e.g. after someone else took the bike.
  const [availabilityCheck, setAvailabilityCheck] = useState(0);
  const [result, setResult] = useState<BookingFormState>({});
  const [submitting, startSubmit] = useTransition();

  // The site keeps a visited page alive in the background (cacheComponents),
  // so this form's state would outlive a new link such as a bike page's
  // "Book this bike" and keep the bikes chosen on an earlier visit. When the
  // address changes, the bikes and trip in it win. The address follows the
  // visitor's own choices (changeSlots, chooseDropoff), so it always says
  // what the form shows.
  const searchParams = useSearchParams();
  const urlModel = searchParams.get("model");
  const urlAlso = searchParams.get("also");
  const urlDropoff = searchParams.get("dropoff");
  // How long a trip was set on the bike's page (?days=14): choosing the pick-up
  // day then fills in the drop-off day. Used once, then gone from the address.
  const plannedDays = startDate ? null : parsePlannedDays(searchParams.get("days"));
  const urlKey = `${urlModel}|${urlAlso}|${urlDropoff}`;
  const [appliedUrl, setAppliedUrl] = useState(urlKey);
  if (appliedUrl !== urlKey) {
    // Adjusting state while rendering, as React recommends over an effect.
    setAppliedUrl(urlKey);
    const idOf = (slug: string | null) => catalog.models.find((m) => m.slug === slug)?.id ?? null;
    const also = parseAlso(urlAlso).map(idOf);
    setSlots((now) =>
      [idOf(urlModel) ?? now[0].modelId, ...also].map((modelId, i) => ({
        modelId,
        quantities: now[i]?.quantities ?? {},
      })),
    );
    const city = catalog.routes.find((r) => r.toCity === urlDropoff)?.toCity;
    setDropoff(city ?? "SAIGON");
  }

  function updateAddress(changes: Record<string, string | null>) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  function changeSlots(next: Slot[]) {
    const slug = (slot: Slot) => catalog.models.find((m) => m.id === slot.modelId)?.slug ?? null;
    setSlots(next);
    updateAddress({
      model: slug(next[0]),
      also:
        next
          .slice(1)
          .map((slot) => slug(slot) ?? NOT_CHOSEN)
          .join(",") || null,
    });
  }

  function chooseDropoff(city: Dropoff) {
    setDropoff(city);
    updateAddress({ dropoff: city === "SAIGON" ? null : city });
  }

  const usd = (vnd: number) => formatUsdApprox(vnd, catalog.usdToVndRate);
  const route = dropoff === "SAIGON" ? null : catalog.routes.find((r) => r.toCity === dropoff);

  // ── Dates ────────────────────────────────────────────────────────────────
  // The picker only offers valid trips; this is a second check.
  const dateProblem = useMemo(() => {
    if (!startDate || !endDate) return null;
    if (startDate < today) return t.pastDate;
    if (endDate < startDate) return t.endBeforeStart;
    return null;
  }, [startDate, endDate, today, t]);
  const datesReady = Boolean(startDate && endDate) && !dateProblem;
  const tripLength = datesReady ? tripDays({ start: startDate, end: endDate }) : null;

  // Live availability for the chosen trip. While the answer for the current
  // trip hasn't arrived yet, the list shows as loading.
  const availabilityKey = datesReady
    ? `${dropoff}|${startDate}|${endDate}|${availabilityCheck}`
    : null;
  const availability: Availability = !availabilityKey
    ? { state: "idle" }
    : fetched?.key !== availabilityKey
      ? { state: "loading" }
      : fetched.counts
        ? { state: "ready", counts: fetched.counts }
        : { state: "error" };

  useEffect(() => {
    if (!availabilityKey) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ dropoff, start: startDate, end: endDate });
    fetch(`/api/availability?${params}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((body: { counts: Record<string, number> }) =>
        setFetched({ key: availabilityKey, counts: body.counts }),
      )
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Availability check failed", error);
          setFetched({ key: availabilityKey, counts: null });
        }
      });
    return () => controller.abort();
  }, [availabilityKey, dropoff, startDate, endDate]);

  function freeCount(m: CatalogModel): number | null {
    if (availability.state !== "ready") return null;
    return availability.counts[m.id] ?? 0;
  }

  // The chosen bikes, unless there are no more of them for the dates now selected.
  const taken: Record<string, number> = {};
  const models = slots.map((slot) => {
    const model = catalog.models.find((m) => m.id === slot.modelId);
    if (!model) return null;
    const free = freeCount(model);
    const already = taken[model.id] ?? 0;
    if (free !== null && free <= already) return null;
    taken[model.id] = already + 1;
    return model;
  });
  const several = slots.length > 1;
  const chosenNames = models.flatMap((m) => (m ? [m.name] : []));
  const bikeN = (index: number) => fill(t.bikeN, { n: index + 1 });
  const missingBike = models.indexOf(null);
  const activeModel = models[active];

  /** How many of this model the other bikes of the request already take. */
  const takenByOthers = (m: CatalogModel) =>
    models.filter((other, i) => i !== active && other?.id === m.id).length;

  // Set by a tap or click in the list: then the next bike still to choose
  // comes up by itself. Not with the keyboard, where moving through the list
  // already chooses.
  const pointerUsed = useRef(false);

  function chooseModel(m: CatalogModel) {
    changeSlots(slots.map((slot, i) => (i === active ? { ...slot, modelId: m.id } : slot)));
    if (!pointerUsed.current) return;
    const next = models.findIndex((other, i) => i !== active && other === null);
    if (next !== -1) setActiveSlot(next);
  }

  function addBike() {
    if (slots.length >= MAX_BIKES_ONLINE) return;
    changeSlots([...slots, { modelId: null, quantities: {} }]);
    // The first bike still to choose, which may be an earlier one.
    setActiveSlot(missingBike === -1 ? slots.length : missingBike);
  }

  /** Takes out a bike that isn't chosen yet, or else the last one. */
  function removeBike() {
    if (!several) return;
    const empty = models.lastIndexOf(null);
    const gone = empty === -1 ? slots.length - 1 : empty;
    changeSlots(slots.filter((_, i) => i !== gone));
    setActiveSlot(gone <= active ? Math.max(0, active - 1) : active);
  }

  // ── Prices ───────────────────────────────────────────────────────────────
  const addOnsOf = (index: number): AddOnChoice[] => {
    const model = models[index];
    if (!model) return [];
    const { quantities } = slots[index];
    return catalog.addOns
      .filter((a) => (quantities[a.id] ?? 0) > 0)
      .map((a) => ({
        addOnId: a.id,
        name: a.name,
        pricing: a.pricing,
        unitPrice: addOnUnitPrice(a, model.id),
        quantity: quantities[a.id],
      }));
  };

  function setQuantity(index: number, addOnId: string, quantity: number) {
    setSlots((now) =>
      now.map((slot, i) =>
        i === index ? { ...slot, quantities: { ...slot.quantities, [addOnId]: quantity } } : slot,
      ),
    );
  }

  // The price next to an extra: for the chosen bike, or "from" the cheapest.
  function extraPrice(a: CatalogAddOn, model: CatalogModel | null): string {
    if (model) return formatVnd(addOnUnitPrice(a, model.id));
    const prices = catalog.models.map((m) => addOnUnitPrice(a, m.id));
    const low = Math.min(...prices);
    return low === Math.max(...prices) ? formatVnd(low) : fill(t.from, { price: formatVnd(low) });
  }

  const priceFor = (m: CatalogModel, addOns: AddOnChoice[] = []) =>
    datesReady
      ? quote({
          startDate,
          endDate,
          rates: m,
          oneWay: route
            ? { minDays: route.minDays, feeVnd: m.oneWayFees[route.toCity] ?? null }
            : null,
          addOns,
          depositVnd: catalog.depositVnd,
        })
      : null;

  const quotes = models.map((m, i) => {
    const priced = m ? priceFor(m, addOnsOf(i)) : null;
    return m && priced?.ok ? { model: m, quote: priced.quote } : null;
  });
  // Every bike with its price, once they all have one.
  const priced = quotes.every((q) => q !== null) ? quotes : null;
  const sum = (key: "totalVnd" | "depositVnd" | "balanceVnd") =>
    (priced ?? []).reduce((total, { quote: q }) => total + q[key], 0);
  const totalVnd = sum("totalVnd");
  // The booking deposit, next to the tick box: per bike, or its whole price if that's less.
  const depositVnd = priced ? sum("depositVnd") : catalog.depositVnd * slots.length;
  const depositLabel = `${formatVnd(depositVnd)} (${usd(depositVnd)})`;
  // Known from the dates alone, before a bike is chosen.
  const tooShortForRoute = Boolean(route && tripLength && tripLength < route.minDays);
  // The first drop-off day that makes the trip long enough.
  const earliestDropoff =
    route && startDate ? shiftDay(startDate, route.minDays - 1, startDate) : null;

  const canReserve = datesReady && priced !== null && availability.state !== "loading";

  // The details are checked here before sending, so a missing field shows at
  // once, next to the field, instead of after a trip to the server.
  function missingDetails(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = t.fieldErrors.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = t.fieldErrors.email;
    if (phone.replace(/\D/g, "").length < 6) errors.phone = t.fieldErrors.phone;
    if (!acceptDeposit) errors.acceptDeposit = t.fieldErrors.acceptDeposit;
    return errors;
  }
  const formRef = useRef<HTMLFormElement>(null);

  // Phones: the bar at the bottom steps aside once the summary (with its own
  // send button) is on screen, so only one scarlet button shows at a time.
  const [summaryInView, setSummaryInView] = useState(false);
  useEffect(() => {
    const summary = document.getElementById("summary");
    if (!summary) return;
    const observer = new IntersectionObserver(([entry]) => setSummaryInView(entry.isIntersecting));
    observer.observe(summary);
    return () => observer.disconnect();
  }, []);

  // ── Submit ───────────────────────────────────────────────────────────────
  function reserve(event: React.FormEvent) {
    event.preventDefault();
    if (!canReserve || !priced) return;
    const missing = missingDetails();
    if (Object.keys(missing).length > 0) {
      setResult({ fieldErrors: missing, error: t.checkFields });
      // Take the visitor to the first field to fix.
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    startSubmit(async () => {
      // On success the server sends the customer to their booking page.
      const state = await createOnlineBooking({
        dropoffCity: dropoff,
        startDate,
        endDate,
        bikes: priced.map(({ model }, i) => ({
          modelId: model.id,
          addOns: addOnsOf(i).map((a) => ({ addOnId: a.addOnId, quantity: a.quantity })),
        })),
        name,
        email,
        phone: phone || undefined,
        note: note || undefined,
        acceptDeposit,
        website,
        lang,
      });
      setResult(state ?? {});
      // The bike may have just gone: refresh the list.
      if (state?.error) setAvailabilityCheck((n) => n + 1);
    });
  }

  // The server's messages are in English; show the one for the field in this language.
  const fieldErrors = t.fieldErrors as Record<string, string>;
  const fieldError = (field: string) =>
    result.fieldErrors?.[field] ? (fieldErrors[field] ?? result.fieldErrors[field]) : undefined;

  // A message goes away as soon as its field is changed, and the one by the
  // button goes with the last of them.
  function clearError(field: string) {
    setResult((r) => {
      if (!r.fieldErrors?.[field]) return r;
      const rest = Object.fromEntries(Object.entries(r.fieldErrors).filter(([k]) => k !== field));
      return Object.keys(rest).length > 0 ? { ...r, fieldErrors: rest } : {};
    });
  }

  return (
    <form ref={formRef} className={styles.layout} onSubmit={reserve} noValidate>
      <div>
        {/* 1. Where */}
        <fieldset className={styles.section}>
          <legend className={styles.heading}>{t.whereTitle}</legend>
          <div className={styles.options}>
            <Option
              checked={dropoff === "SAIGON"}
              onChange={() => chooseDropoff("SAIGON")}
              name="dropoff"
              label={t.returnLabel}
              note={t.returnNote}
            />
            {catalog.routes.map((r) => (
              <Option
                key={r.toCity}
                checked={dropoff === r.toCity}
                onChange={() => chooseDropoff(r.toCity)}
                name="dropoff"
                label={fill(t.oneWayLabel, { city: cityLabel(r.toCity) })}
                note={fill(t.oneWayNote, { days: r.minDays, usual: t.usualDays[r.toCity] })}
              />
            ))}
          </div>
          <p className={styles.hint}>
            {t.startNorth} <a href={contactHref}>{t.contactUs}</a> {t.startNorthEnd}
          </p>
        </fieldset>

        {/* 2. Dates */}
        <fieldset className={styles.section}>
          <legend className={styles.heading}>{t.datesTitle}</legend>
          <DateRangePicker
            range={{ start: startDate, end: endDate }}
            onChange={(range) => {
              setStartDate(range.start);
              setEndDate(range.end);
              updateAddress({ start: range.start || null, end: range.end || null, days: null });
            }}
            today={today}
            minDays={route?.minDays}
            plannedDays={plannedDays}
            hintEndMin={route ? fill(t.datesHintEndMin, { days: route.minDays }) : undefined}
            lang={lang}
            daysLabel={daysLabel}
            lengthNote={tripLength ? fill(t.daysIncluded, { days: daysLabel(tripLength) }) : null}
            labels={{
              pickUp: t.pickUp,
              dropOff: route ? fill(t.dropOffIn, { city: cityLabel(route.toCity) }) : t.dropOff,
              placeholder: t.datePlaceholder,
              calendar: t.calendarLabel,
              hintStart: t.datesHintStart,
              hintEnd: t.datesHintEnd,
              prevMonth: t.prevMonth,
              nextMonth: t.nextMonth,
              close: t.closeCalendar,
              dayPickUp: t.dayPickUp,
              dayDropOff: t.dayDropOff,
            }}
          />
          <div aria-live="polite">
            {dateProblem && <p className={styles.warn}>{dateProblem}</p>}
            {tooShortForRoute && route && (
              <p className={styles.warn}>
                {fill(t.tooShort, {
                  days: route.minDays,
                  date: earliestDropoff ? date(earliestDropoff) : "",
                })}
              </p>
            )}
            {tripLength && !tooShortForRoute && (
              <p className={styles.ok}>{fill(t.daysIncluded, { days: daysLabel(tripLength) })}</p>
            )}
          </div>
        </fieldset>

        {/* 3. Bike */}
        <fieldset className={styles.section}>
          <legend className={styles.heading}>{t.bikeTitle}</legend>
          <div className={styles.howMany}>
            <span id="how-many-bikes">{t.howManyBikes}</span>
            <div role="group" aria-labelledby="how-many-bikes" className={styles.stepper}>
              <button
                type="button"
                aria-label={t.bikeLess}
                disabled={!several}
                onClick={removeBike}
              >
                <span aria-hidden="true">−</span>
              </button>
              <output aria-live="polite">{slots.length}</output>
              <button
                type="button"
                aria-label={t.bikeMore}
                disabled={slots.length >= MAX_BIKES_ONLINE}
                onClick={addBike}
              >
                <span aria-hidden="true">+</span>
              </button>
            </div>
          </div>
          {slots.length >= MAX_BIKES_ONLINE && (
            <p className={styles.hint}>{fill(t.moreBikes, { n: MAX_BIKES_ONLINE })}</p>
          )}
          {/* Which bike the list below is for. Stays in view while scrolling it. */}
          {several && (
            <div className={styles.slots}>
              {slots.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === active}
                  className={styles.slot}
                  onClick={() => setActiveSlot(i)}
                >
                  <b>{bikeN(i)}</b>
                  <span>{models[i]?.name ?? t.chooseBike}</span>
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite" className={styles.hint}>
            {!datesReady && t.chooseDates}
            {availability.state === "loading" && t.checking}
            {availability.state === "error" && t.checkFailed}
          </div>
          <div
            className={styles.bikes}
            onPointerDown={() => (pointerUsed.current = true)}
            onKeyDown={() => (pointerUsed.current = false)}
          >
            {[true, false].map((noClutch) => {
              const group = catalog.models.filter((m) => m.noClutch === noClutch);
              if (group.length === 0) return null;
              return (
                <Fragment key={String(noClutch)}>
                  <h3 className={styles.bikeGroup}>
                    {noClutch ? common.noClutch : common.withClutch}
                  </h3>
                  {group.map((m) => {
                    const free = freeCount(m);
                    const price = priceFor(m);
                    const noRoute =
                      route !== null &&
                      route !== undefined &&
                      m.oneWayFees[route.toCity] === undefined;
                    // Left for this bike of the request, after the others.
                    const left = free === null ? null : free - takenByOthers(m);
                    const soldOut = left !== null && left <= 0;
                    const on = m.id === activeModel?.id;
                    const chosenFor = several
                      ? models.flatMap((other, i) => (other?.id === m.id ? [bikeN(i)] : []))
                      : [];
                    const disabled = soldOut || noRoute;
                    return (
                      <label
                        key={m.id}
                        className={`${styles.bike} ${on ? styles.bikeOn : ""} ${disabled ? styles.bikeOff : ""}`}
                      >
                        <input
                          type="radio"
                          name="bike"
                          className={styles.visuallyHidden}
                          checked={on}
                          disabled={disabled}
                          onChange={() => chooseModel(m)}
                        />
                        <Image
                          src={m.image}
                          alt=""
                          width={1200}
                          height={800}
                          sizes="(max-width: 859px) 72px, 200px"
                          className={styles.bikeImage}
                        />
                        <span className={styles.bikeName}>
                          {m.name}{" "}
                          {chosenFor.length > 0 && (
                            <span className={styles.chosenFor}>{chosenFor.join(", ")}</span>
                          )}
                        </span>
                        {/* The type and, if any, the availability note: one line in the
                      phone rows; on laptop cards the note stays at the bottom. */}
                        <span className={styles.bikeMeta}>
                          <span className={styles.small}>{m.kind}</span>
                          {noRoute && <span className={styles.status}>{t.notForTrip}</span>}
                          {!noRoute && soldOut && (
                            <span className={styles.status}>
                              {free === 0 ? t.bookedOut : t.noMoreFree}
                            </span>
                          )}
                          {!noRoute && left !== null && left > 0 && left <= 2 && (
                            <span className={styles.statusLow}>
                              {fill(t.onlyLeft, { n: left })}
                            </span>
                          )}
                        </span>
                        {price?.ok ? (
                          <span className={styles.price}>
                            {formatVnd(price.quote.rentalVnd + price.quote.oneWayFeeVnd)}
                            <span>
                              {" "}
                              {usd(price.quote.rentalVnd + price.quote.oneWayFeeVnd)}{" "}
                              {fill(t.forDays, { days: daysLabel(price.quote.days) })}
                            </span>
                          </span>
                        ) : (
                          <span className={styles.price}>
                            {formatVnd(m.dailyRate)}
                            <span>
                              {" "}
                              {usd(m.dailyRate)} {t.perDay}
                            </span>
                          </span>
                        )}
                        {route && m.oneWayFees[route.toCity] !== undefined && (
                          <span className={`${styles.small} ${styles.bikeNote}`}>
                            {/* Only the price of a whole trip has the fee in it, not the price per day. */}
                            {fill(price?.ok ? t.inclFee : t.plusFee, {
                              fee: formatVnd(m.oneWayFees[route.toCity]!),
                            })}
                          </span>
                        )}
                        {!price?.ok && !route && (
                          <span className={`${styles.small} ${styles.bikeNote}`}>
                            {fill(t.fromLongest, { price: formatVnd(lowestRate(m)) })}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </Fragment>
              );
            })}
          </div>
          {fieldError("bikes") && <p className={styles.warn}>{fieldError("bikes")}</p>}
        </fieldset>

        {/* 4. Extras */}
        {catalog.addOns.length > 0 && (
          <fieldset className={styles.section}>
            <legend className={styles.heading}>{t.extrasTitle}</legend>
            {slots.map((slot, index) => (
              <div
                key={index}
                role={several ? "group" : undefined}
                aria-labelledby={several ? `extras-${index}` : undefined}
              >
                {several && (
                  <p id={`extras-${index}`} className={styles.extrasBike}>
                    {bikeN(index)}
                    <span>{models[index]?.name ?? t.chooseBike}</span>
                  </p>
                )}
                {catalog.addOns.map((a) => {
                  const quantity = slot.quantities[a.id] ?? 0;
                  const label = (
                    <span className={styles.grow}>
                      {a.name}
                      {a.description && <small className={styles.addonNote}>{a.description}</small>}
                    </span>
                  );
                  const price = (
                    <span className={styles.addonPrice}>
                      <b>{extraPrice(a, models[index])}</b>
                      <small>{a.pricing === "PER_DAY" ? t.perDayExtra : t.oneOffEach}</small>
                    </span>
                  );
                  // One allowed: a tick box. More (helmets, gloves): how many.
                  return a.maxQuantity === 1 ? (
                    <label key={a.id} className={styles.addon}>
                      <input
                        type="checkbox"
                        checked={quantity > 0}
                        onChange={(e) => setQuantity(index, a.id, e.target.checked ? 1 : 0)}
                      />
                      {label}
                      {price}
                    </label>
                  ) : (
                    <div key={a.id} className={styles.addon}>
                      <select
                        aria-label={`${several ? `${bikeN(index)}, ` : ""}${fill(t.howMany, { name: a.name })}`}
                        value={quantity}
                        onChange={(e) => setQuantity(index, a.id, Number(e.target.value))}
                        className={styles.qty}
                      >
                        {Array.from({ length: a.maxQuantity + 1 }, (_, n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      {label}
                      {price}
                    </div>
                  );
                })}
              </div>
            ))}
            {missingBike !== -1 &&
              catalog.addOns.some((a) => Object.keys(a.modelPrices).length > 0) && (
                <p className={styles.small}>{t.chooseBikeInsurance}</p>
              )}
          </fieldset>
        )}

        {/* 5. Details */}
        <fieldset className={styles.section}>
          <legend className={styles.heading}>
            {fill(t.detailsTitle, { n: catalog.addOns.length > 0 ? 5 : 4 })}
          </legend>
          <div className={styles.details}>
            <TextField
              label={t.fullName}
              value={name}
              onChange={(v) => {
                setName(v);
                clearError("name");
              }}
              error={fieldError("name")}
              autoComplete="name"
              required
            />
            <TextField
              label={t.email}
              type="email"
              value={email}
              onChange={(v) => {
                setEmail(v);
                clearError("email");
              }}
              error={fieldError("email")}
              autoComplete="email"
              hint={t.emailHint}
              required
            />
            <TextField
              label={t.phone}
              type="tel"
              value={phone}
              onChange={(v) => {
                setPhone(v);
                clearError("phone");
              }}
              error={fieldError("phone")}
              autoComplete="tel"
              hint={t.phoneHint}
              required
            />
            <label className={`${styles.field} ${styles.wide}`}>
              <span>{t.note}</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={1000}
              />
            </label>
            {/* Hidden from people; spam bots fill it in. */}
            <label className={styles.honeypot} aria-hidden="true">
              Website
              <input
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </label>
          </div>
        </fieldset>
      </div>

      {/* Summary */}
      <aside className={styles.ticket} id="summary" aria-label={t.summary}>
        <div className={styles.ticketLabel}>{t.summary}</div>
        <div className={styles.ticketBike}>
          {several ? fill(t.nBikes, { n: slots.length }) : (models[0]?.name ?? t.chooseBike)}
        </div>
        <div className={styles.ticketMeta}>
          {fill(t.dateRange, {
            start: startDate ? date(startDate) : "—",
            end: endDate ? date(endDate) : "—",
          })}
          <br />
          {dropoffLabel(dropoff)}
        </div>
        <div className={styles.perf} />
        {priced ? (
          <div aria-live="polite">
            {priced.map(({ model, quote: q }, i) => (
              <div key={i} className={several ? styles.ticketSlot : undefined}>
                {several && (
                  <div className={styles.ticketSlotName}>
                    {bikeN(i)} · {model.name}
                  </div>
                )}
                <Line
                  label={fill(t.rental, { days: daysLabel(q.days) })}
                  value={formatVnd(q.rentalVnd)}
                />
                {!several && <Saving model={model} days={q.days} t={t} />}
                {q.oneWayFeeVnd > 0 && (
                  <Line label={t.oneWayFee} value={formatVnd(q.oneWayFeeVnd)} />
                )}
                {q.addOnLines.map((l) => (
                  <Line
                    key={l.addOnId}
                    label={l.quantity > 1 ? `${l.name} × ${l.quantity}` : l.name}
                    value={formatVnd(l.totalVnd)}
                  />
                ))}
              </div>
            ))}
            <div className={`${styles.line} ${styles.total}`}>
              <span>{t.total}</span>
              <span>
                {/* Counts to the new total when extras or dates change. */}
                <AnimatedNumber value={totalVnd} format={formatVnd} />
                <small className={styles.usd}>{usd(totalVnd)}</small>
              </span>
            </div>
            <Line
              label={several ? fill(t.depositMany, { n: slots.length }) : t.depositNow}
              value={formatVnd(depositVnd)}
              sub={usd(depositVnd)}
            />
            <Line label={t.balance} value={formatVnd(sum("balanceVnd"))} />
          </div>
        ) : (
          <p className={styles.ticketMeta}>
            {several && datesReady && missingBike !== -1
              ? fill(t.chooseNth, { n: missingBike + 1 })
              : t.choosePrompt}
          </p>
        )}

        <p className={styles.ticketSecurity}>{t.security}</p>

        <label className={styles.accept}>
          <input
            type="checkbox"
            checked={acceptDeposit}
            onChange={(e) => {
              setAcceptDeposit(e.target.checked);
              clearError("acceptDeposit");
            }}
            required
            aria-invalid={fieldError("acceptDeposit") ? true : undefined}
            aria-describedby={fieldError("acceptDeposit") ? "accept-error" : undefined}
          />
          <span>{fill(t.accept, { deposit: depositLabel })}</span>
        </label>
        {fieldError("acceptDeposit") && (
          <p id="accept-error" className={styles.ticketWarn}>
            {fieldError("acceptDeposit")}
          </p>
        )}
        <a href={props.cancelHref} className={styles.ticketLink}>
          {t.cancelLink}
        </a>
        {/* The reassurance sits right above the button (owner, 2026-11-22). */}
        <p className={styles.ticketFree}>{t.fine}</p>

        <button
          className={styles.reserve}
          type="submit"
          disabled={!canReserve || submitting}
          data-umami-event="Reserve"
        >
          {submitting ? t.reserving : t.reserve}
        </button>
        <div aria-live="assertive">
          {result.error && <p className={styles.ticketWarn}>{result.error}</p>}
        </div>
        <div className={styles.ticketHelp}>
          <WhatsAppLink
            variant="link"
            label={t.help}
            message={
              chosenNames.length > 0 && startDate && endDate
                ? fill(t.helpMessageTrip, {
                    bike: bikeList(chosenNames),
                    start: date(startDate),
                    end: date(endDate),
                  })
                : t.helpMessage
            }
          />
        </div>
      </aside>

      {/* Phones: the ticket is at the end of the page, so the bike, the dates
          and the total stay in view in a bar at the bottom of the screen. */}
      <div
        className={`${styles.mobileBar} ${summaryInView ? styles.mobileBarAway : ""}`}
        data-bottom-bar="booking"
      >
        {priced ? (
          <>
            <div className={styles.mobileBarTrip}>
              <span className={styles.mobileBarBike}>
                {several ? fill(t.nBikes, { n: slots.length }) : priced[0].model.name}{" "}
                <span className={styles.mobileBarDates}>
                  {formatDateRange(startDate, endDate, lang)}
                </span>
              </span>
              <span className={styles.mobileBarLine}>
                <b>
                  <span className={styles.srOnly}>{t.mobileTotal} </span>
                  <AnimatedNumber value={totalVnd} format={formatVnd} />
                </b>
                <span className={styles.mobileBarUsd}>{usd(totalVnd)}</span>
              </span>
            </div>
            <a href="#summary" className={styles.mobileBarCta}>
              {t.review}
            </a>
          </>
        ) : (
          <p className={styles.mobileBarPrompt}>
            {several && datesReady && missingBike !== -1
              ? fill(t.chooseNth, { n: missingBike + 1 })
              : t.barPrompt}
          </p>
        )}
      </div>
    </form>
  );
}

function Option(props: {
  checked: boolean;
  onChange: () => void;
  name: string;
  label: string;
  note: string;
}) {
  return (
    <label className={`${styles.opt} ${props.checked ? styles.optOn : ""}`}>
      <input type="radio" name={props.name} checked={props.checked} onChange={props.onChange} />
      <span className={styles.grow}>{props.label}</span>
      <span className={styles.small}>{props.note}</span>
    </label>
  );
}

function TextField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  const id = useId();
  const note = props.error ?? props.hint;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        type={props.type ?? "text"}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        autoComplete={props.autoComplete}
        required={props.required}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
      />
      {note && (
        <small id={`${id}-note`} className={props.error ? styles.fieldError : styles.fieldHint}>
          {note}
        </small>
      )}
    </div>
  );
}

// Under the rental price: the saving on a long rental, or how to get one.
function Saving({ model, days, t }: { model: CatalogModel; days: number; t: Messages["book"] }) {
  const saving = savingVsDaily(model, days);
  if (saving > 0) {
    return <p className={styles.saving}>{fill(t.savingYes, { saving: formatVnd(saving) })}</p>;
  }
  if (model.weeklyRate >= model.dailyRate) return null;
  return (
    <p className={styles.saving}>
      {fill(t.savingHint, {
        days: WEEKLY_FROM_DAYS,
        weekly: formatVnd(model.weeklyRate),
        daily: formatVnd(model.dailyRate),
      })}
    </p>
  );
}

function Line({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className={styles.line}>
      <span>{label}</span>
      <span>
        {value}
        {sub && <small className={styles.usd}>{sub}</small>}
      </span>
    </div>
  );
}

/** The lowest price per day: the longest tier the model has a price for. */
function lowestRate(model: CatalogModel): number {
  return Math.min(...pricedTiers(model).map((tier) => tier.rate));
}
