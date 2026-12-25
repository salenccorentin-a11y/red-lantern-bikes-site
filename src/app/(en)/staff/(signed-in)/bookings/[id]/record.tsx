// The rental record: what the customer pays, the security deposit and the
// notes, in one form with the check-out button. The amounts come from the
// booking; staff only change them when something else was agreed. Checked out
// means paid in full (owner, 25 December 2026).

import Link from "next/link";
import { formatVnd } from "@/lib/money";
import { VND_HINT, isPaid, rentalAmounts, type PricedBooking } from "@/lib/rental-money";
import { checkOutAction, saveRecordAction } from "./actions";
import { PickupFields, type HandoverBooking } from "./handover";
import styles from "../../../staff.module.css";

type RecordBooking = HandoverBooking &
  PricedBooking & {
    addOnsVnd: number;
    paidNote: string | null;
    transferNote: string | null;
    insuranceNote: string | null;
    helmetNote: string | null;
    staffNote: string | null;
    problemsNote: string | null;
  };

/** The same amounts parseVnd accepts, so the browser stops "350$" before anything is lost. */
const VND_PATTERN = "\\s*(0|[0-9]{4,}|[0-9]{1,3}([., ][0-9]{3})+)\\s*(₫|đ|vnd|VND)?\\s*";

const dots = (vnd: number) => (vnd > 0 ? String(vnd).replace(/\B(?=(\d{3})+$)/g, ".") : "");

export function RentalRecord({
  booking: b,
  siblings,
  canCheckOut,
}: {
  booking: RecordBooking;
  siblings: { id: string; bike: { plate: string } | null }[];
  canCheckOut: boolean;
}) {
  const money = rentalAmounts(b);
  const closed = b.status === "CANCELLED" || b.status === "EXPIRED";
  const extras = b.addOnsVnd - money.insuranceVnd;
  const before = [
    b.paidNote && `Paid: ${b.paidNote}`,
    b.transferNote && `Transfer: ${b.transferNote}`,
    b.insuranceNote && `Insurance: ${b.insuranceNote}`,
  ].filter(Boolean);

  return (
    <section className={styles.panel} id="record">
      <h2>Rental record</h2>
      {siblings.length > 0 && (
        <p className={styles.muted}>
          Rented with {siblings.length === 1 ? "another bike" : `${siblings.length} other bikes`}:{" "}
          {siblings.map((s, i) => (
            <span key={s.id}>
              {i > 0 ? ", " : ""}
              <Link href={`/staff/bookings/${s.id}`}>{s.bike?.plate ?? "bike"}</Link>
            </span>
          ))}
          . Each bike has its own record, with its own amounts.
        </p>
      )}
      {/* A new key after a save, so the boxes show what was saved. */}
      <form
        key={[money.rentalVnd, money.insuranceVnd, money.transferVnd].join()}
        action={saveRecordAction}
        className={styles.form}
      >
        <input type="hidden" name="id" value={b.id} />
        <div className={styles.inlineForm}>
          {!closed &&
            (
              [
                ["rental", "Rental (VND)", money.rentalVnd],
                ["insurance", "Insurance (VND)", money.insuranceVnd],
                ["transfer", "Transfer (VND)", money.transferVnd],
              ] as const
            ).map(([name, label, vnd]) => (
              <label key={name} className={styles.field}>
                <span>{label}</span>
                <input type="hidden" name={`${name}Was`} value={dots(vnd)} />
                <input
                  name={name}
                  inputMode="numeric"
                  pattern={VND_PATTERN}
                  title={VND_HINT}
                  defaultValue={dots(vnd)}
                  placeholder={name === "rental" ? "e.g. 1.500.000" : "None"}
                />
              </label>
            ))}
          <label className={styles.field}>
            <span>Security deposit</span>
            <input
              name="deposit"
              defaultValue={b.depositNote ?? ""}
              placeholder="e.g. 300$ or Passport"
              maxLength={500}
            />
          </label>
        </div>
        {!closed && (
          <p>
            <b>
              {isPaid(b) ? "Paid" : "To pay by pick-up"}: {formatVnd(money.totalVnd)}
            </b>{" "}
            <span className={styles.muted}>
              for rental, insurance and transfer
              {extras > 0 && `, with ${formatVnd(extras)} of extras in the rental`}
            </span>
          </p>
        )}
        {before.length > 0 && (
          <p className={styles.muted}>Noted before in words: {before.join(" · ")}</p>
        )}
        {canCheckOut && <PickupFields b={b} />}
        <label className={styles.field}>
          <span>Helmet</span>
          <input
            name="helmet"
            defaultValue={b.helmetNote ?? ""}
            placeholder="e.g. FF 20$"
            maxLength={500}
          />
        </label>
        <label className={styles.field}>
          <span>Notes (only staff see these)</span>
          <textarea name="notes" rows={3} defaultValue={b.staffNote ?? ""} maxLength={2000} />
        </label>
        <label className={styles.field}>
          <span>Problems on the way</span>
          <textarea
            name="problems"
            rows={2}
            defaultValue={b.problemsNote ?? ""}
            maxLength={2000}
            placeholder="e.g. 80k spark plug"
          />
        </label>
        {canCheckOut && (
          <p className={styles.muted}>
            Check out only when the customer has paid everything: it counts as paid from then on.
          </p>
        )}
        {/* Save comes first: pressing Enter in a box uses the first button. */}
        <div className={styles.buttonRow}>
          <button className={styles.secondary}>Save rental record</button>
          {canCheckOut && (
            <button formAction={checkOutAction} className={styles.primary}>
              All paid, check out
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
