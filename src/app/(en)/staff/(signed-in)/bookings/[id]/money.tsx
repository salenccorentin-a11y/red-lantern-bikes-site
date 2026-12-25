// The money of a rental: what it costs, what was received, what's left, and
// the forms to record a payment or an agreed price. With several bikes, the
// sums are for the whole rental, since customers usually pay once.

import { formatDisplayDate, toIsoDate, todayInSaigon } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { rentalMoney } from "@/lib/rental-money";
import type { Payment } from "@/generated/prisma/client";
import { METHODS, PURPOSES } from "@/server/payments";
import { cancelPaymentAction, recordPaymentAction, setPriceAction } from "./actions";
import styles from "../../../staff.module.css";

type Bike = {
  id: string;
  status: string;
  source: string;
  totalVnd: number;
  priceAgreed: boolean;
  payments: Payment[];
};

export function RentalMoneyPanel({ booking, others }: { booking: Bike; others: Bike[] }) {
  const all = [booking, ...others];
  const money = rentalMoney(all);
  const payments = all
    .flatMap((b) => b.payments)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const today = todayInSaigon();
  const several = others.length > 0;
  const closed = booking.status === "CANCELLED" || booking.status === "EXPIRED";
  const beforePickup = booking.status === "PENDING_PAYMENT" || booking.status === "CONFIRMED";
  const agreed = all.some((b) => b.priceAgreed);
  const deposited = payments.some((p) => p.status === "PAID" && p.purpose === "DEPOSIT");

  return (
    <section className={styles.panel} id="payments">
      <h2>Payments{several ? ` for the ${all.length} bikes` : ""}</h2>
      <dl className={styles.sums}>
        <div>
          <dt>{agreed ? "Agreed price" : "Price"}</dt>
          <dd>{money.totalVnd > 0 ? formatVnd(money.totalVnd) : "Not set"}</dd>
        </div>
        <div>
          <dt>Received</dt>
          <dd>{formatVnd(money.receivedVnd)}</dd>
        </div>
        {!closed && money.dueVnd !== null && (
          <div className={money.dueVnd > 0 ? styles.owed : undefined}>
            <dt>{money.dueVnd < 0 ? "Paid too much" : "Still to pay"}</dt>
            <dd>{formatVnd(Math.abs(money.dueVnd))}</dd>
          </div>
        )}
      </dl>
      {!closed && money.dueVnd === null && (
        <p className={styles.muted}>
          {several && money.totalVnd > 0 ? "One of the bikes" : "This rental"} has no price on the
          site. Set the agreed price below to see what&apos;s left to pay.
        </p>
      )}

      {payments.length > 0 && (
        <ul className={styles.payments}>
          {payments.map((p) => {
            const off = p.status === "CANCELLED";
            return (
              <li key={p.id}>
                <span className={off ? styles.crossedOut : undefined}>
                  <b>{formatVnd(p.amountVnd)}</b> · {PURPOSES[p.purpose]} · {METHODS[p.method]}
                  {p.paidOn && ` · ${formatDisplayDate(toIsoDate(p.paidOn))}`}
                  {p.note && ` · ${p.note}`}
                </span>
                {!off && (
                  <form action={cancelPaymentAction}>
                    <input type="hidden" name="id" value={booking.id} />
                    <input type="hidden" name="paymentId" value={p.id} />
                    <button className={styles.linkButton}>Cross out</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form action={recordPaymentAction} className={styles.form}>
        <input type="hidden" name="id" value={booking.id} />
        <div className={styles.inlineForm}>
          <label className={styles.field}>
            <span>Amount (VND)</span>
            <input name="amount" inputMode="numeric" placeholder="e.g. 1.500.000" required />
          </label>
          <label className={styles.field}>
            <span>For</span>
            <select
              name="purpose"
              defaultValue={beforePickup && !deposited ? "DEPOSIT" : "BALANCE"}
            >
              {Object.entries(PURPOSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>How</span>
            <select name="method" defaultValue="CASH">
              {Object.entries(METHODS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Date</span>
            <input type="date" name="paidOn" defaultValue={today} max={today} />
          </label>
          <label className={styles.field}>
            <span>Note (optional)</span>
            <input name="note" maxLength={300} />
          </label>
        </div>
        <p className={styles.muted}>
          Not for the security deposit (cash or passport you give back): that goes in the pick-up
          checklist. Damage also goes in the bike&apos;s repair log.
        </p>
        <div>
          <button className={styles.secondary}>Record payment</button>
        </div>
      </form>

      {!closed && (
        <details className={styles.more}>
          <summary>{agreed ? "Change the agreed price" : "Agreed another price?"}</summary>
          <form action={setPriceAction} className={styles.form}>
            <input type="hidden" name="id" value={booking.id} />
            <input type="hidden" name="ids" value={all.map((b) => b.id).join(",")} />
            <label className={styles.field}>
              <span>
                Agreed price for the whole rental{several ? ` (${all.length} bikes)` : ""}, extras
                and one-way fee included (VND)
              </span>
              <input
                name="price"
                inputMode="numeric"
                defaultValue={agreed && money.totalVnd > 0 ? money.totalVnd : ""}
              />
            </label>
            <div className={styles.buttonRow}>
              <button className={styles.secondary}>Save price</button>
              <span className={styles.muted}>
                {booking.source === "IMPORT"
                  ? "Empty = no price."
                  : "Empty = back to the usual price."}
              </span>
            </div>
          </form>
        </details>
      )}
    </section>
  );
}
