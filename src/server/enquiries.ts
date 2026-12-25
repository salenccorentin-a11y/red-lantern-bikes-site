// Enquiries from the contact page (and, before 16 Nov 2026, the tour pages).

import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { parseIsoDate, toIsoDate } from "@/lib/dates";
import { normaliseEmail } from "@/server/auth";

const HOUR_MS = 3_600_000;
/** Most enquiries one email address can send per hour. */
const MAX_PER_HOUR = 5;

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(max).optional(),
  );

export const enquiryInput = z.object({
  kind: z.enum(["TOUR", "REVERSE_ROUTE", "GENERAL"]),
  topic: optionalText(80),
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.preprocess(
    (v) => (typeof v === "string" ? normaliseEmail(v) : v),
    z.email("Please enter a valid email address.").max(200),
  ),
  phone: optionalText(40),
  message: z
    .string()
    .trim()
    .min(10, "Please tell us a little more (10 characters or more).")
    .max(3000),
  preferredStart: optionalText(10).refine(
    (s) => !s || parseIsoDate(s) !== null,
    "Please choose a valid date.",
  ),
  riders: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce.number().int().min(1).max(30).optional(),
  ),
  // Filled in only by spam bots.
  website: z.string().max(0).optional(),
});

export type EnquiryResult = { ok: true } | { ok: false; error: string; field?: string };

export async function createEnquiry(
  db: PrismaClient,
  raw: unknown,
  now: Date = new Date(),
): Promise<EnquiryResult & { enquiryId?: string }> {
  const parsed = enquiryInput.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue.path[0] ?? "");
    // A bot filled in the hidden field: pretend all is well and save nothing.
    if (field === "website") return { ok: true };
    return { ok: false, error: issue.message, field };
  }
  const { kind, topic, name, email, phone, message, riders, preferredStart } = parsed.data;

  const recent = await db.enquiry.count({
    where: { email, createdAt: { gte: new Date(now.getTime() - HOUR_MS) } },
  });
  if (recent >= MAX_PER_HOUR) {
    return {
      ok: false,
      error: "We've received several messages from you already. We'll be in touch soon.",
    };
  }

  const enquiry = await db.enquiry.create({
    data: {
      kind,
      topic,
      name,
      email,
      phone,
      message,
      riders,
      preferredStart: preferredStart ? parseIsoDate(preferredStart) : null,
      createdAt: now,
    },
  });
  return { ok: true, enquiryId: enquiry.id };
}

/** Enquiries nobody has answered yet, for the number in the staff menu. */
export function openEnquiries(db: PrismaClient): Promise<number> {
  return db.enquiry.count({ where: { handledAt: null } });
}

/**
 * What an enquiry already tells us for the walk-in form. The message goes in
 * the note, cut to what the form accepts.
 */
export async function bookingFromEnquiry(db: PrismaClient, id: string) {
  const e = await db.enquiry.findUnique({ where: { id } });
  if (!e) return null;
  const about = [e.topic, e.riders && `${e.riders} ${e.riders === 1 ? "rider" : "riders"}`];
  const lead = about.filter(Boolean).join(", ");
  return {
    enquiryId: e.id,
    name: e.name,
    email: e.email,
    phone: e.phone ?? "",
    startDate: e.preferredStart ? toIsoDate(e.preferredStart) : null,
    note: `Enquiry${lead ? ` (${lead})` : ""}: ${e.message}`.slice(0, 1000),
  };
}

export async function markEnquiryHandled(
  db: PrismaClient,
  id: string,
  staffId: string,
  handled: boolean,
) {
  await db.enquiry.update({
    where: { id },
    data: handled
      ? { handledAt: new Date(), handledById: staffId }
      : { handledAt: null, handledById: null },
  });
}
