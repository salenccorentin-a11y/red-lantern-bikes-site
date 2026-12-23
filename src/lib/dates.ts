// Calendar days as "YYYY-MM-DD" strings. Rentals are booked by date only, so
// there are no times or timezones in the maths: every day is a UTC midnight
// Date internally, which also matches how Prisma stores DATE columns.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

/** "2026-11-03" → Date at UTC midnight, or null if it isn't a real calendar day. */
export function parseIsoDate(value: string): Date | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  // Rejects dates like 2026-02-30 that JavaScript would roll over to March.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Rental length counting both the pick-up and drop-off days: 10 → 17 Oct is 8. */
export function daysInclusive(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

/** Today's date in Saigon, whatever timezone the server runs in. */
export function todayInSaigon(now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now);
}

/** Date formats for the site's languages (see src/i18n/config.ts). */
const DATE_LOCALES = { en: "en-GB", fr: "fr-FR", ko: "ko-KR", vi: "vi-VN" } as const;
type DateLanguage = keyof typeof DATE_LOCALES;

/** "2026-11-01" → "Sun 1 Nov 2026" (or the same in French or Korean), for customers. */
export function formatDisplayDate(isoDate: string, lang: DateLanguage = "en"): string {
  const date = parseIsoDate(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat(DATE_LOCALES[lang], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(date)
    .replace(",", "");
}

/**
 * "1 – 8 Dec" or "28 Dec – 3 Jan", in the page's language. Node puts narrow
 * spaces around the dash and Chrome plain ones; the page must read the same on
 * both, or React throws the server's version away and draws it again.
 */
export function formatDateRange(start: string, end: string, lang: DateLanguage = "en"): string {
  const from = parseIsoDate(start);
  const to = parseIsoDate(end);
  if (!from || !to) return "";
  return new Intl.DateTimeFormat(DATE_LOCALES[lang], {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .formatRange(from, to)
    .replace(/[\u2009\u202f\u00a0]/g, " ");
}

/**
 * "2026-11-01" → "1 Nov" for the staff area's narrow phone columns; the year
 * is added ("1 Nov 25") when it isn't `currentYear`.
 */
export function formatShortDate(isoDate: string, currentYear: number): string {
  const date = parseIsoDate(isoDate);
  if (!date) return isoDate;
  const dayMonth = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
  const year = date.getUTCFullYear();
  return year === currentYear ? dayMonth : `${dayMonth} ${String(year).slice(2)}`;
}

/** A moment in Saigon time, e.g. "16 Oct 2026, 10:00". */
export function formatSaigonDateTime(moment: Date, lang: DateLanguage = "en"): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[lang], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(moment);
}
