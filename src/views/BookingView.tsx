// A customer's own booking page, in any language (/booking/<code>,
// /fr/booking/<code>, /ko/booking/<code>). Private: reached only through the
// link in their email, and kept out of search engines.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Fragment, Suspense } from "react";
import styles from "@/app/(en)/(booking)/booking/[token]/booking.module.css";
import ui from "@/components/ui.module.css";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import {
  addOnText,
  daysLabel,
  dropoffLabelFor,
  formatDate,
  formatDateTime,
  getMessages,
} from "@/i18n";
import { fill, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { localize } from "@/i18n/paths";
import { bikeList } from "@/lib/bike-list";
import { toIsoDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import { getSettings } from "@/server/availability";
import { releaseExpiredHolds } from "@/server/bookings";

export function bookingMetadata(lang: Locale): Metadata {
  return {
    title: getMessages(lang).booking.metaTitle,
    // Private page: keep it out of search engines.
    robots: { index: false, follow: false },
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function BookingView({ lang, token }: { lang: Locale; token: Promise<string> }) {
  const t = getMessages(lang).booking;
  return (
    <main className={styles.page}>
      <Suspense fallback={<p className={styles.muted}>{t.loading}</p>}>
        <BookingDetails lang={lang} token={token} />
      </Suspense>
    </main>
  );
}

async function BookingDetails(props: { lang: Locale; token: Promise<string> }) {
  const { lang } = props;
  const token = await props.token;
  if (!UUID.test(token)) notFound();
  await connection();

  // Make sure a request that ran out unanswered shows as such.
  await releaseExpiredHolds(db);

  const include = {
    bikeModel: true,
    addOns: { include: { addOn: { select: { slug: true } } } },
  } as const;
  const opened = await db.booking.findUnique({ where: { viewToken: token }, include });
  if (!opened) notFound();
  // Several bikes in one request: the page shows them all, without the ones
  // cancelled since (unless they all are).
  const group = opened.groupId
    ? await db.booking.findMany({
        where: { groupId: opened.groupId },
        include,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })
    : [opened];
  const kept = group.filter((b) => b.status !== "CANCELLED");
  const bikes = kept.length > 0 ? kept : group;
  const booking = bikes[0];
  const several = bikes.length > 1;
  const sum = (key: "totalVnd" | "depositVnd" | "balanceVnd") =>
    bikes.reduce((total, b) => total + b[key], 0);
  const settings = await getSettings(db);
  const usd = (vnd: number) => formatUsdApprox(vnd, settings.usdToVndRate);
  const t = getMessages(lang).booking;
  const date = (day: Date) => formatDate(lang, toIsoDate(day));

  return (
    <article className={styles.card}>
      <p className={styles.reference}>
        {fill(t.reference, { reference: bikes.map((b) => b.reference).join(", ") })}
      </p>
      <StatusBanner
        t={t}
        several={several}
        status={booking.status}
        until={booking.holdExpiresAt ? formatDateTime(lang, booking.holdExpiresAt) : null}
      />

      <dl className={styles.grid}>
        <Item label={t.bike} value={bikeList(bikes.map((b) => b.bikeModel.name))} />
        <Item label={t.dropoff} value={dropoffLabelFor(lang, booking.dropoffCity)} />
        <Item label={t.pickUp} value={date(booking.startDate)} />
        <Item label={t.dropOff} value={date(booking.endDate)} />
      </dl>

      <div className={styles.lines}>
        {bikes.map((b) => (
          <Fragment key={b.id}>
            {several && <p className={styles.bikeName}>{b.bikeModel.name}</p>}
            <Line
              label={fill(t.rental, { days: daysLabel(lang, b.days) })}
              value={formatVnd(b.rentalVnd)}
            />
            {b.oneWayFeeVnd > 0 && <Line label={t.oneWayFee} value={formatVnd(b.oneWayFeeVnd)} />}
            {b.addOns.map((a) => (
              <Line
                key={a.id}
                label={addOnText(lang, a.addOn.slug, { name: a.name, description: null }).name}
                value={formatVnd(a.totalVnd)}
              />
            ))}
          </Fragment>
        ))}
        <Line
          label={t.total}
          value={formatVnd(sum("totalVnd"))}
          sub={usd(sum("totalVnd"))}
          strong
        />
        <Line label={t.deposit} value={formatVnd(sum("depositVnd"))} sub={usd(sum("depositVnd"))} />
        <Line label={t.balance} value={formatVnd(sum("balanceVnd"))} />
      </div>

      {/* No payment on the site yet: the shop accepts the request, then
          arranges the deposit with the customer directly. */}
      {(booking.status === "EXPIRED" || booking.status === "CANCELLED") && (
        <div className={ui.actions}>
          <Link href={localize(lang, "/book")} className={styles.button}>
            {t.newBooking}
          </Link>
          <WhatsAppLink
            label={getMessages(lang).common.askWhatsApp}
            message={`Hi Red Lantern Bikes! About my booking request ${booking.reference}.`}
          />
        </div>
      )}
    </article>
  );
}

function StatusBanner(props: {
  t: Messages["booking"];
  several: boolean;
  status: string;
  until: string | null;
}) {
  const { t, several } = props;
  switch (props.status) {
    case "PENDING_PAYMENT":
      return (
        <div className={styles.banner}>
          <h1>{t.heldTitle}</h1>
          <p>
            {fill(several ? t.heldTextMany : t.heldText, { until: props.until ?? t.heldTomorrow })}
          </p>
        </div>
      );
    case "CONFIRMED":
    case "CHECKED_OUT":
    case "COMPLETED":
      return (
        <div className={`${styles.banner} ${styles.bannerOk}`}>
          <h1>{t.confirmedTitle}</h1>
          <p>{several ? t.confirmedTextMany : t.confirmedText}</p>
        </div>
      );
    case "EXPIRED":
      return (
        <div className={`${styles.banner} ${styles.bannerOff}`}>
          <h1>{t.expiredTitle}</h1>
          <p>{several ? t.expiredTextMany : t.expiredText}</p>
        </div>
      );
    default:
      return (
        <div className={`${styles.banner} ${styles.bannerOff}`}>
          <h1>{t.cancelledTitle}</h1>
          <p>{t.cancelledText}</p>
        </div>
      );
  }
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Line(props: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className={`${styles.line} ${props.strong ? styles.lineStrong : ""}`}>
      <span>{props.label}</span>
      <span>
        {props.value}
        {props.sub && <small>{props.sub}</small>}
      </span>
    </div>
  );
}
