// The pick-up and return checklist, with the check-out and check-in buttons.
// Every field is optional.

import { formatSaigonDateTime } from "@/lib/dates";
import { checkInAction, checkOutAction, savePickupAction, saveReturnAction } from "./actions";
import styles from "../../../staff.module.css";

export type HandoverBooking = {
  id: string;
  status: string;
  odometerOutKm: number | null;
  odometerInKm: number | null;
  helmetsOut: number | null;
  helmetsBack: number | null;
  depositNote: string | null;
  workshopSentAt: Date | null;
  depositReturnedAt: Date | null;
  archivedAt: Date | null;
};

const km = (n: number) => `${n.toLocaleString("en-US")} km`;

function PickupFields({ b }: { b: HandoverBooking }) {
  return (
    <>
      <div className={styles.inlineForm}>
        <label className={styles.field}>
          <span>Security deposit</span>
          <input
            name="deposit"
            defaultValue={b.depositNote ?? ""}
            placeholder="e.g. 300$ or Passport"
            maxLength={500}
          />
        </label>
        <label className={styles.field}>
          <span>Odometer (km)</span>
          <input
            name="odometer"
            inputMode="numeric"
            defaultValue={b.odometerOutKm ?? ""}
            placeholder="e.g. 24500"
          />
        </label>
        <label className={styles.field}>
          <span>Helmets given</span>
          <input name="helmets" inputMode="numeric" defaultValue={b.helmetsOut ?? ""} />
        </label>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          name="workshop"
          value="yes"
          defaultChecked={b.workshopSentAt != null}
        />{" "}
        Workshop link sent
      </label>
    </>
  );
}

function ReturnFields({ b }: { b: HandoverBooking }) {
  return (
    <>
      <div className={styles.inlineForm}>
        <label className={styles.field}>
          <span>
            Odometer (km){b.odometerOutKm != null ? `, left with ${km(b.odometerOutKm)}` : ""}
          </span>
          <input name="odometer" inputMode="numeric" defaultValue={b.odometerInKm ?? ""} />
        </label>
        <label className={styles.field}>
          <span>Helmets back{b.helmetsOut != null ? `, of ${b.helmetsOut} given` : ""}</span>
          <input name="helmets" inputMode="numeric" defaultValue={b.helmetsBack ?? ""} />
        </label>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          name="depositReturned"
          value="yes"
          defaultChecked={b.depositReturnedAt != null}
        />{" "}
        Security deposit given back{b.depositNote ? ` (${b.depositNote})` : ""}
      </label>
    </>
  );
}

function pickupSummary(b: HandoverBooking) {
  return [
    b.depositNote && `deposit ${b.depositNote}`,
    b.odometerOutKm != null && km(b.odometerOutKm),
    b.helmetsOut != null && `${b.helmetsOut} ${b.helmetsOut === 1 ? "helmet" : "helmets"}`,
    b.workshopSentAt && "Workshop link sent",
  ].filter(Boolean);
}

function returnSummary(b: HandoverBooking) {
  return [
    b.odometerInKm != null && km(b.odometerInKm),
    b.odometerInKm != null &&
      b.odometerOutKm != null &&
      `${km(b.odometerInKm - b.odometerOutKm)} ridden`,
    b.helmetsBack != null && `${b.helmetsBack} of ${b.helmetsOut ?? "?"} helmets back`,
    b.depositReturnedAt && `deposit given back ${formatSaigonDateTime(b.depositReturnedAt)}`,
  ].filter(Boolean);
}

export function CheckOutForm({ b }: { b: HandoverBooking }) {
  return (
    <form action={checkOutAction} className={styles.form}>
      <input type="hidden" name="id" value={b.id} />
      <PickupFields b={b} />
      <div>
        <button className={styles.primary}>Check out: customer takes the bike</button>
      </div>
    </form>
  );
}

export function CheckInForm({ b }: { b: HandoverBooking }) {
  return (
    <form action={checkInAction} className={styles.form}>
      <input type="hidden" name="id" value={b.id} />
      <ReturnFields b={b} />
      <div>
        <button className={styles.primary}>Check in: bike is back</button>
      </div>
    </form>
  );
}

/** What was noted at pick-up and return, each with a form to correct it. */
export function HandoverNotes({ b }: { b: HandoverBooking }) {
  const back = b.status === "COMPLETED";
  const pickup = pickupSummary(b);
  const returned = returnSummary(b);
  const missing =
    b.helmetsOut != null && b.helmetsBack != null ? Math.max(0, b.helmetsOut - b.helmetsBack) : 0;
  return (
    <>
      <details className={styles.more}>
        <summary>At pick-up: {pickup.length > 0 ? pickup.join(" · ") : "nothing noted"}</summary>
        <form action={savePickupAction} className={styles.form}>
          <input type="hidden" name="id" value={b.id} />
          <PickupFields b={b} />
          <div>
            <button className={styles.secondary}>Save pick-up details</button>
          </div>
        </form>
      </details>
      {back && (
        <>
          <details className={styles.more}>
            <summary>
              At the return: {returned.length > 0 ? returned.join(" · ") : "nothing noted"}
            </summary>
            <form action={saveReturnAction} className={styles.form}>
              <input type="hidden" name="id" value={b.id} />
              <ReturnFields b={b} />
              <div>
                <button className={styles.secondary}>Save return details</button>
              </div>
            </form>
          </details>
          {b.depositNote && !b.depositReturnedAt && !b.archivedAt && (
            <p className={styles.error}>
              The security deposit ({b.depositNote}) isn&apos;t marked as given back.
            </p>
          )}
          {missing > 0 && (
            <p className={styles.error}>
              {missing} {missing === 1 ? "helmet is" : "helmets are"} missing.
            </p>
          )}
        </>
      )}
    </>
  );
}
