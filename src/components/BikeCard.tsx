import Image from "next/image";
import Link from "next/link";
import { pageSlug } from "@/content/bikes";
import { bikeFacts, getMessages, kindLabel, modelContent } from "@/i18n";
import { fill, type Locale } from "@/i18n/config";
import { bikeHref } from "@/i18n/bike-href";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import type { PublicModel } from "@/server/fleet";
import { HoverLift } from "./motion/HoverLift";
import { SharedElement } from "./motion/SharedElement";
import styles from "./BikeCard.module.css";

export function BikeCard({
  model,
  usdRate,
  lang = "en",
  rowOnPhones = false,
}: {
  model: PublicModel;
  usdRate: number;
  lang?: Locale;
  /** Phones: a short row, photo on the left, instead of a full card. */
  rowOnPhones?: boolean;
}) {
  const content = modelContent(lang, model);
  const t = getMessages(lang).common;
  // The second engine of a shared page (NVX155) has no text of its own.
  const cc = pageSlug(model.slug) === model.slug ? undefined : bikeFacts(model.slug).engineCc;
  const summary = cc ? fill(getMessages(lang).bikes.scooterEngine, { cc }) : content?.summary;
  return (
    <HoverLift className={rowOnPhones ? `${styles.lift} ${styles.row}` : styles.lift}>
      <Link href={bikeHref(lang, model.slug)} className={styles.card}>
        {/* Grows into the photo on the bike's page (same name there). */}
        <SharedElement name={`bike-${model.slug}`}>
          <Image
            src={model.image}
            alt={model.name}
            width={1200}
            height={800}
            sizes="(max-width: 600px) 90vw, (max-width: 1000px) 45vw, 340px"
            className={styles.image}
          />
        </SharedElement>
        <span className={styles.body}>
          <span className={styles.kind}>{kindLabel(lang, model.kind)}</span>
          <span className={styles.name}>{model.name}</span>
          {summary && <span className={styles.summary}>{summary}</span>}
          <span className={styles.price}>
            {formatVnd(model.dailyRate)}
            <small> {t.aDay}</small>
            <span className={styles.usd}>{formatUsdApprox(model.dailyRate, usdRate)}</span>
          </span>
        </span>
      </Link>
    </HoverLift>
  );
}
