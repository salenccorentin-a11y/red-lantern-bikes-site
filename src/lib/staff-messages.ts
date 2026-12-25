// WhatsApp messages staff send to customers. Each opens WhatsApp with the text
// ready; nothing is sent until staff press send there, so they can change it
// first. Facts come from the booking and from src/content/business.ts, the
// same as in the emails.

import { ADDRESS_LINE, BUSINESS, mapsLink } from "@/content/business";
import type { City } from "@/generated/prisma/enums";
import { CITY_NAME } from "@/lib/cities";
import { formatDisplayDate } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { whatsappDigits } from "@/lib/oil";

/**
 * A wa.me link, or null without a usable number. WhatsApp needs the country
 * code, so a local number ("0382…") gives null rather than a dead link.
 */
export function whatsappTo(phone: string | null | undefined, text: string): string | null {
  const digits = whatsappDigits(phone);
  if (!digits || digits.startsWith("0")) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** "Honda XR150", "2 × Honda XR150", "Honda XR150 and Yamaha NVX125". */
export function bikeNames(names: string[]): string {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  const parts = [...counts].map(([name, n]) => (n > 1 ? `${n} × ${name}` : name));
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
}

export type MessageData = {
  name: string;
  reference: string;
  bikes: string[];
  /** "YYYY-MM-DD" */
  startDate: string;
  endDate: string;
  dropoffCity: City;
  depositVnd: number;
  /** What's left to pay; null when it isn't known for sure. */
  dueVnd: number | null;
  siteUrl: string;
};

export type StaffMessage = {
  id: "deposit" | "pickup" | "workshop" | "return" | "late";
  label: string;
  text: string;
};

const TEXT: Record<StaffMessage["id"], { label: string; text: (d: MessageData) => string }> = {
  deposit: {
    label: "Booking deposit",
    // Ends open on purpose: staff add the payment details.
    text: (d) =>
      `Hi ${firstName(d.name)}, this is Red Lantern Bikes. Your booking ${d.reference} (${bikeNames(d.bikes)}) is confirmed. To pay the deposit of ${formatVnd(d.depositVnd)}: `,
  },
  pickup: {
    label: "Pick-up details",
    text: (d) =>
      [
        `Hi ${firstName(d.name)}! Your ${bikeNames(d.bikes)} will be ready on ${formatDisplayDate(d.startDate)}.`,
        `The shop: ${ADDRESS_LINE}. ${BUSINESS.hours}.`,
        `Map: ${mapsLink()}`,
        `Please bring the security deposit: your passport, or cash (US$300 for a scooter, US$500 for a motorcycle). You get it back with the bike.`,
        ...(d.dueVnd && d.dueVnd > 0 ? [`Left to pay: ${formatVnd(d.dueVnd)}.`] : []),
        `What time are you coming?`,
      ].join("\n"),
  },
  workshop: {
    label: "Workshop link",
    text: (d) =>
      `Hi ${firstName(d.name)}! Here is the guide for your bike: ${d.siteUrl}/workshop\nChoose your bike and keep the page on your phone. It shows what each part does and what to do if something goes wrong.`,
  },
  return: {
    label: "Return reminder",
    text: (d) =>
      d.dropoffCity === "SAIGON"
        ? `Hi ${firstName(d.name)}! Your rental ends on ${formatDisplayDate(d.endDate)}. What time will you bring the bike back? If you want to keep it longer, tell me and I'll check if it's free.`
        : `Hi ${firstName(d.name)}! Your rental ends on ${formatDisplayDate(d.endDate)}. The drop-off point in ${CITY_NAME[d.dropoffCity]} takes bikes back between 9am and 4pm. What time will you be there?`,
  },
  late: {
    label: "Ask when it's back",
    text: (d) =>
      `Hi ${firstName(d.name)}! Your rental ended on ${formatDisplayDate(d.endDate)}. When are you bringing the bike back? If you want to keep it longer, tell me and I'll check if it's free.`,
  },
};

export function staffMessage(id: StaffMessage["id"], d: MessageData): StaffMessage {
  return { id, label: TEXT[id].label, text: TEXT[id].text(d) };
}

/** The messages that make sense for a booking in this state. */
export function messagesFor(status: string, late: boolean, d: MessageData): StaffMessage[] {
  const ids: StaffMessage["id"][] =
    status === "CONFIRMED"
      ? ["deposit", "pickup", "workshop"]
      : status === "CHECKED_OUT"
        ? ["workshop", late ? "late" : "return"]
        : [];
  return ids.map((id) => staffMessage(id, d));
}

/** The start of a reply to an enquiry; staff write the rest. */
export function enquiryReply(name: string): string {
  return `Hi ${firstName(name)}! This is Red Lantern Bikes, thanks for your message. `;
}
