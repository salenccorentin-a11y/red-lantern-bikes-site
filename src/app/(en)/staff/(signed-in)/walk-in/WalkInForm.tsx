"use client";

import { useActionState, useState } from "react";
import { formatVnd } from "@/lib/money";
import { addOnUnitPrice, quote } from "@/lib/pricing";
import type { Catalog } from "@/server/catalog";
import { createWalkIn, type WalkInState } from "./actions";
import styles from "../../staff.module.css";

type Props = {
  catalog: Catalog;
  bikes: { id: string; plate: string; modelId: string }[];
  today: string;
};

/** One bike of the rental. `key` stays the same when another line is removed. */
type Line = { key: number; modelId: string; bikeId: string; quantities: Record<string, number> };

const MAX_BIKES = 10;

const lineBox = {
  border: "1px solid var(--line)",
  borderRadius: 6,
  padding: 12,
  margin: 0,
  display: "grid",
  gap: 12,
} as const;

export function WalkInForm({ catalog, bikes, today }: Props) {
  const [state, action, pending] = useActionState<WalkInState, FormData>(createWalkIn, {});
  const [lines, setLines] = useState<Line[]>([{ key: 0, modelId: "", bikeId: "", quantities: {} }]);
  const [dropoff, setDropoff] = useState<"SAIGON" | "HANOI" | "DA_NANG">("SAIGON");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState("");

  const route = dropoff === "SAIGON" ? null : catalog.routes.find((r) => r.toCity === dropoff);

  const update = (key: number, change: Partial<Line>) =>
    setLines((all) => all.map((l) => (l.key === key ? { ...l, ...change } : l)));
  const addLine = () =>
    setLines((all) => [
      ...all,
      // Same model as the last bike: groups often rent the same scooter.
      {
        key: Math.max(...all.map((l) => l.key)) + 1,
        modelId: all[all.length - 1]?.modelId ?? "",
        bikeId: "",
        quantities: {},
      },
    ]);
  const removeLine = (key: number) => setLines((all) => all.filter((l) => l.key !== key));

  const priceOf = (line: Line) => {
    const model = catalog.models.find((m) => m.id === line.modelId);
    if (!model || !startDate || !endDate) return null;
    return quote({
      startDate,
      endDate,
      rates: model,
      oneWay:
        dropoff === "SAIGON"
          ? null
          : { minDays: route?.minDays ?? 1, feeVnd: model.oneWayFees[dropoff] ?? null },
      addOns: catalog.addOns
        .filter((a) => (line.quantities[a.id] ?? 0) > 0)
        .map((a) => ({
          addOnId: a.id,
          name: a.name,
          pricing: a.pricing,
          unitPrice: addOnUnitPrice(a, model.id),
          quantity: line.quantities[a.id],
        })),
      depositVnd: catalog.depositVnd,
    });
  };
  const prices = lines.map(priceOf);
  const allPriced = prices.every((p) => p?.ok);
  const total = prices.reduce((sum, p) => sum + (p?.ok ? p.quote.totalVnd : 0), 0);
  const days = prices.flatMap((p) => (p?.ok ? [p.quote.days] : []))[0];
  const oneWayFees = prices.reduce((sum, p) => sum + (p?.ok ? p.quote.oneWayFeeVnd : 0), 0);
  const belowMin = prices.find((p) => p && !p.ok && p.error.code === "BELOW_MIN_DAYS");
  const several = lines.length > 1;

  return (
    <form action={action} className={`${styles.form} ${styles.panel}`}>
      <div className={styles.row}>
        <label className={styles.field}>
          <span>Pick-up</span>
          <input
            type="date"
            name="startDate"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </label>
        <label className={styles.field}>
          <span>Drop-off date</span>
          <input
            type="date"
            name="endDate"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </label>
        <label className={styles.field}>
          <span>Drop-off</span>
          <select
            name="dropoffCity"
            value={dropoff}
            onChange={(e) => setDropoff(e.target.value as typeof dropoff)}
          >
            <option value="SAIGON">Back to the shop</option>
            {catalog.routes.map((r) => (
              <option key={r.toCity} value={r.toCity}>
                One-way to {r.toCity === "HANOI" ? "Hanoi" : "Da Nang"}
              </option>
            ))}
          </select>
        </label>
      </div>
      {startDate && startDate < today && (
        <p className={styles.muted} style={{ margin: 0 }}>
          Pick-up date in the past: the rental is recorded on those days. If the customer already
          has the bike, check it out on the booking page.
        </p>
      )}

      {lines.map((line, n) => {
        const model = catalog.models.find((m) => m.id === line.modelId);
        // A plate picked on another line can't be picked twice.
        const takenElsewhere = new Set(
          lines.filter((l) => l.key !== line.key && l.bikeId).map((l) => l.bikeId),
        );
        const price = prices[n];
        return (
          <fieldset key={line.key} style={lineBox}>
            <legend style={{ padding: "0 6px", fontWeight: 600 }}>
              {several ? `Bike ${n + 1}` : "Bike"}
            </legend>
            <div className={styles.row}>
              <label className={styles.field}>
                <span>Bike model</span>
                <select
                  name={`bikes.${n}.modelId`}
                  value={line.modelId}
                  onChange={(e) => update(line.key, { modelId: e.target.value, bikeId: "" })}
                  required
                >
                  <option value="">Choose…</option>
                  {catalog.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.field}>
                <span>Bike</span>
                <select
                  name={`bikes.${n}.bikeId`}
                  value={line.bikeId}
                  onChange={(e) => update(line.key, { bikeId: e.target.value })}
                >
                  <option value="">Any free bike</option>
                  {bikes
                    .filter((b) => b.modelId === line.modelId && !takenElsewhere.has(b.id))
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.plate}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            {catalog.addOns.length > 0 && (
              <div className={styles.row}>
                {catalog.addOns.map((a) => (
                  <label key={a.id}>
                    <select
                      name={`bikes.${n}.addOn:${a.id}`}
                      value={line.quantities[a.id] ?? 0}
                      onChange={(e) =>
                        update(line.key, {
                          quantities: { ...line.quantities, [a.id]: Number(e.target.value) },
                        })
                      }
                    >
                      {Array.from({ length: a.maxQuantity + 1 }, (_, q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>{" "}
                    {a.name} ({formatVnd(model ? addOnUnitPrice(a, model.id) : a.price)}
                    {a.pricing === "PER_DAY" ? "/day" : " each"}
                    {!model && Object.keys(a.modelPrices).length > 0 ? ", depends on bike" : ""})
                  </label>
                ))}
              </div>
            )}

            {several && (
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                {price?.ok && (
                  <span className={styles.muted}>{formatVnd(price.quote.totalVnd)}</span>
                )}
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => removeLine(line.key)}
                >
                  Remove this bike
                </button>
              </div>
            )}
          </fieldset>
        );
      })}
      {lines.length < MAX_BIKES && (
        <div>
          <button type="button" className={styles.secondary} onClick={addLine}>
            + Add another bike
          </button>
        </div>
      )}

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Customer name</span>
          <input name="name" autoComplete="off" required />
        </label>
        <label className={styles.field}>
          <span>Phone or WhatsApp</span>
          <input name="phone" type="tel" autoComplete="off" />
        </label>
        <label className={styles.field}>
          <span>Email (optional)</span>
          <input name="email" type="email" autoComplete="off" />
        </label>
      </div>
      <label className={styles.field}>
        <span>Note (optional)</span>
        <textarea name="note" rows={2} maxLength={1000} />
      </label>

      <div aria-live="polite">
        {allPriced && days != null && (
          <p>
            <b>{formatVnd(total)}</b> for {days} days
            {several && `, ${lines.length} bikes`}
            {oneWayFees > 0 && ` (incl. one-way fees ${formatVnd(oneWayFees)})`}
          </p>
        )}
        {belowMin && !belowMin.ok && belowMin.error.code === "BELOW_MIN_DAYS" && (
          <p className={styles.error}>This trip needs at least {belowMin.error.minDays} days.</p>
        )}
        {state.error && <p className={styles.error}>{state.error}</p>}
      </div>
      <div>
        <button className={styles.primary} disabled={pending}>
          {pending
            ? "Booking…"
            : several
              ? `Create booking (${lines.length} bikes)`
              : "Create booking"}
        </button>
      </div>
    </form>
  );
}
