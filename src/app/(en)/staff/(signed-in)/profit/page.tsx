// Owners only: profit per bike for a period (default: this month).

import Link from "next/link";
import { Suspense } from "react";
import { addDays, formatDisplayDate, parseIsoDate, toIsoDate, todayInSaigon } from "@/lib/dates";
import { db } from "@/lib/db";
import { formatVnd } from "@/lib/money";
import { profitReport } from "@/server/profit";
import { requireOwner } from "@/server/staff-session";
import styles from "../../staff.module.css";

export default function ProfitPage(props: PageProps<"/staff/profit">) {
  return (
    <>
      <h1>Profit per bike</h1>
      <Suspense fallback={<p className={styles.muted}>Adding it up…</p>}>
        <Profit searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

function monthBounds(anyDay: Date) {
  const start = new Date(Date.UTC(anyDay.getUTCFullYear(), anyDay.getUTCMonth(), 1));
  const end = addDays(new Date(Date.UTC(anyDay.getUTCFullYear(), anyDay.getUTCMonth() + 1, 1)), -1);
  return { start, end };
}

async function Profit({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireOwner();
  const query = await searchParams;
  const thisMonth = monthBounds(parseIsoDate(todayInSaigon())!);
  const from = (typeof query.from === "string" && parseIsoDate(query.from)) || thisMonth.start;
  const to = (typeof query.to === "string" && parseIsoDate(query.to)) || thisMonth.end;

  const { bikes: rows, unpriced, withoutBikeVnd } = await profitReport(db, from, to);
  const total = rows.reduce(
    (t, r) => ({
      rentals: t.rentals + r.rentals,
      rentalDays: t.rentalDays + r.rentalDays,
      receivedVnd: t.receivedVnd + r.receivedVnd,
      unconfirmedVnd: t.unconfirmedVnd + r.unconfirmedVnd,
      costVnd: t.costVnd + r.costVnd,
      profitVnd: t.profitVnd + r.profitVnd,
    }),
    {
      rentals: 0,
      rentalDays: 0,
      receivedVnd: 0,
      unconfirmedVnd: 0,
      costVnd: 0,
      profitVnd: 0,
    },
  );

  const previous = monthBounds(addDays(from, -1));
  const next = monthBounds(addDays(to, 1));
  const range = (r: { start: Date; end: Date }) =>
    `/staff/profit?from=${toIsoDate(r.start)}&to=${toIsoDate(r.end)}`;

  return (
    <>
      <form className={`${styles.panel} ${styles.row}`} style={{ alignItems: "end" }}>
        <label className={styles.field}>
          <span>From</span>
          <input type="date" name="from" defaultValue={toIsoDate(from)} />
        </label>
        <label className={styles.field}>
          <span>To (included)</span>
          <input type="date" name="to" defaultValue={toIsoDate(to)} />
        </label>
        <div>
          <button className={styles.secondary}>Show</button>
        </div>
        <p style={{ margin: 0 }}>
          <Link href={range(previous)}>← Previous month</Link> ·{" "}
          <Link href={range(next)}>Next month →</Link>
        </p>
      </form>

      <div className={`${styles.panel} ${styles.tableWrap}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Bike</th>
              <th>Model</th>
              <th className={styles.num}>Rentals</th>
              <th className={styles.num}>Days out</th>
              <th className={styles.num}>Received</th>
              <th className={styles.num}>Booked, not confirmed</th>
              <th className={styles.num}>Repairs and incidents</th>
              <th className={styles.num}>Profit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.bikeId}>
                <td>
                  <Link href={`/staff/bikes/${r.bikeId}`}>{r.plate}</Link>
                  {r.status === "RETIRED" && <span className={styles.badge}> retired</span>}
                </td>
                <td>{r.modelName}</td>
                <td className={styles.num}>{r.rentals}</td>
                <td className={styles.num}>{r.rentalDays}</td>
                <td className={styles.num}>{formatVnd(r.receivedVnd)}</td>
                <td className={styles.num}>{formatVnd(r.unconfirmedVnd)}</td>
                <td className={styles.num}>{formatVnd(r.costVnd)}</td>
                <td
                  className={styles.num}
                  style={{ color: r.profitVnd < 0 ? "var(--lantern)" : undefined }}
                >
                  {formatVnd(r.profitVnd)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={2}>All bikes</th>
              <th className={styles.num}>{total.rentals}</th>
              <th className={styles.num}>{total.rentalDays}</th>
              <th className={styles.num}>{formatVnd(total.receivedVnd)}</th>
              <th className={styles.num}>{formatVnd(total.unconfirmedVnd)}</th>
              <th className={styles.num}>{formatVnd(total.costVnd)}</th>
              <th className={styles.num}>{formatVnd(total.profitVnd)}</th>
            </tr>
          </tfoot>
        </table>
      </div>
      {withoutBikeVnd !== 0 && (
        <p>Not in the table: {formatVnd(withoutBikeVnd)} from rentals with no bike on record.</p>
      )}
      {unpriced.length > 0 && (
        <details className={`${styles.panel} ${styles.more}`}>
          <summary>
            {unpriced.length} {unpriced.length === 1 ? "rental counts" : "rentals count"} as 0₫: no
            payment and no price recorded
          </summary>
          <ul className={styles.list}>
            {unpriced.map((b) => (
              <li key={b.id}>
                <Link href={`/staff/bookings/${b.id}#payments`}>
                  {b.customerName} · {formatDisplayDate(toIsoDate(b.startDate))}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className={styles.muted}>
        <b>Received</b> is the payments recorded on the bookings, refunds taken off. A rental with
        no payment recorded counts at its booked price, under <b>Booked, not confirmed</b>. Rentals
        count in the period they started, once the bike has gone out; deposits kept from cancelled
        bookings count too. Damage paid by a customer isn&apos;t in Received: log it in the
        bike&apos;s repair log, where it lowers the cost.
      </p>
    </>
  );
}
