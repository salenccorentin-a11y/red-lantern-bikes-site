import Link from "next/link";
import { bikeHref } from "@/i18n/bike-href";
import { getMessages } from "@/i18n";
import { fill, type Locale } from "@/i18n/config";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import { rateFor, TIERS } from "@/lib/pricing";
import type { PublicModel } from "@/server/fleet";
import styles from "./PriceTable.module.css";

/**
 * The price table folded under its title (owner, 26 December 2026). A link to
 * #prices opens it: the anchor is inside, and browsers unfold what they jump to.
 */
export function FoldingPrices({
  title,
  note,
  ...table
}: {
  title: string;
  note: string;
  models: PublicModel[];
  usdRate: number;
  lang: Locale;
  short?: boolean;
}) {
  return (
    <details className={styles.fold}>
      <summary>
        <h2>{title}</h2>
      </summary>
      <div id="prices" className={styles.inside}>
        <p>{note}</p>
        <PriceTable title={title} {...table} />
      </div>
    </details>
  );
}

/**
 * Every bike's price per day, by length of rental. `short` keeps the three
 * lengths people ask for (a day, a week, a month); otherwise the other two
 * show from tablet width up. A model without a price for a length carries on
 * with the shorter one, as in the booking price.
 */
function PriceTable({
  models,
  usdRate,
  lang,
  title,
  short = false,
}: {
  models: PublicModel[];
  usdRate: number;
  lang: Locale;
  /** Read out by screen readers with the table. */
  title: string;
  short?: boolean;
}) {
  const { common, oneWayPage } = getMessages(lang);
  const isExtra = (tier: string) => tier === "THREE_WEEKS" || tier === "FORTY_FIVE_DAYS";
  const columns = short ? TIERS.filter((t) => !isExtra(t.tier)) : TIERS;
  const cell = (tier: string) => (isExtra(tier) ? `${styles.num} ${styles.extra}` : styles.num);
  return (
    <table className={styles.table} aria-label={title}>
      <thead>
        <tr>
          <th scope="col">{oneWayPage.feesBike}</th>
          {columns.map(({ tier, fromDays }) => (
            <th key={tier} scope="col" className={cell(tier)}>
              {fill(fromDays === 1 ? common.day : common.days, { n: fromDays })}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {models.map((m) => (
          <tr key={m.slug}>
            <th scope="row">
              <Link href={bikeHref(lang, m.slug)}>{m.name}</Link>
            </th>
            {columns.map(({ tier, fromDays }) => {
              const rate = TIERS.filter((t) => t.fromDays <= fromDays).reduce(
                (last, t) => rateFor(m, t.tier) ?? last,
                m.dailyRate,
              );
              return (
                <td key={tier} className={cell(tier)}>
                  {formatVnd(rate)} <small>{formatUsdApprox(rate, usdRate)}</small>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
