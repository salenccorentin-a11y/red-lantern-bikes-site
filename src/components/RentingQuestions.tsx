import styles from "@/app/(en)/(public)/content.module.css";
import { ADDRESS_LINE } from "@/content/business";
import type { RentingText } from "@/content/renting";
import { hoursFor } from "@/i18n";
import { fill, type Locale } from "@/i18n/config";
import { formatUsdApprox, formatVnd } from "@/lib/money";
import type { PublicModel } from "@/server/fleet";

/** Short answers about renting in the city, with today's prices filled in. */
export function RentingQuestions({
  text,
  models,
  settings,
  lang,
}: {
  text: RentingText;
  models: PublicModel[];
  settings: { usdToVndRate: number; depositVnd: number };
  lang: Locale;
}) {
  const byPrice = [...models].sort((a, b) => a.dailyRate - b.dailyRate);
  const [low, high] = [byPrice[0], byPrice[byPrice.length - 1]];
  const fees = models.flatMap((m) => m.oneWayFees.map((f) => f.fee));
  if (!low || fees.length === 0) return null;
  const values = {
    low: formatVnd(low.dailyRate),
    lowUsd: formatUsdApprox(low.dailyRate, settings.usdToVndRate),
    lowBike: low.name,
    high: formatVnd(high.dailyRate),
    highUsd: formatUsdApprox(high.dailyRate, settings.usdToVndRate),
    highBike: high.name,
    deposit: formatVnd(settings.depositVnd),
    feeLow: formatVnd(Math.min(...fees)),
    feeHigh: formatVnd(Math.max(...fees)),
    address: ADDRESS_LINE,
    hours: hoursFor(lang),
  };
  return (
    <div className={`${styles.prose} ${styles.faq}`}>
      {text.questions.map((q) => (
        <details key={q.id}>
          <summary>{q.question}</summary>
          <p>{fill(q.answer, values)}</p>
        </details>
      ))}
    </div>
  );
}
