"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { addDays, formatDisplayDate, toIsoDate } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { parseVnd, VND_HINT } from "@/lib/rental-money";
import { staffMessage, whatsappTo } from "@/lib/staff-messages";
import { swapBike } from "@/server/bike-swap";
import { changeDates, checkIn, checkOut, undoCheckIn } from "@/server/booking-admin";
import {
  ANSWER_ERROR_TEXT,
  acceptRequest,
  declineRequest,
  sendAnswerEmail,
} from "@/server/booking-requests";
import { cancelBooking } from "@/server/bookings";
import { savePickup, saveReturn } from "@/server/handover";
import { cancelPayment, recordPayment, setAgreedPrice } from "@/server/payments";
import { archiveRental, saveRentalRecord, unarchiveRental } from "@/server/rentals";
import { requireStaff } from "@/server/staff-session";

function back(id: string, message: { done?: string; error?: string; undo?: "return" }): never {
  const query = new URLSearchParams(message as Record<string, string>);
  redirect(`/staff/bookings/${encodeURIComponent(id)}?${query}`);
}

/** Accepts an online booking request (same as the link in the shop's email). */
export async function acceptRequestAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const result = await acceptRequest(db, id);
  if (!result.ok) back(id, { error: ANSWER_ERROR_TEXT[result.error] });
  const emailed = await sendAnswerEmail(db, id, { accepted: true });
  back(id, {
    done: emailed
      ? "Accepted. The customer has been emailed. Now contact them to arrange the deposit."
      : "Accepted, but the email to the customer could not be sent. Please tell them yourself.",
  });
}

export async function declineRequestAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const result = await declineRequest(db, id);
  if (!result.ok) back(id, { error: ANSWER_ERROR_TEXT[result.error] });
  const reason = String(form.get("reason") ?? "")
    .trim()
    .slice(0, 1000);
  const emailed = await sendAnswerEmail(db, id, { accepted: false, reason: reason || null });
  back(id, {
    done: emailed
      ? "Declined. The bike is free again and the customer has been emailed."
      : "Declined. The bike is free again, but the email to the customer could not be sent.",
  });
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

const pickupInput = (form: FormData) => ({
  odometer: text(form, "odometer"),
  helmets: text(form, "helmets"),
  deposit: text(form, "deposit"),
  workshopSent: form.get("workshop") === "yes",
});

const returnInput = (form: FormData) => ({
  odometer: text(form, "odometer"),
  helmets: text(form, "helmets"),
  depositReturned: form.get("depositReturned") === "yes",
});

/** Saves the pick-up checklist, then checks the bike out. */
export async function checkOutAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const saved = await savePickup(db, id, pickupInput(form));
  if (!saved.ok) back(id, { error: `${saved.error} The bike isn't checked out yet.` });
  const result = await checkOut(db, id);
  back(id, result.ok ? { done: "Checked out. Have a good ride!" } : { error: result.error });
}

/** Saves the return checklist, then checks the bike in. */
export async function checkInAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const saved = await saveReturn(db, id, returnInput(form));
  if (!saved.ok) back(id, { error: `${saved.error} The bike isn't checked in yet.` });
  const result = await checkIn(db, id);
  back(id, result.ok ? { done: "Checked in.", undo: "return" } : { error: result.error });
}

export async function savePickupAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const result = await savePickup(db, id, pickupInput(form));
  back(id, result.ok ? { done: "Pick-up details saved." } : { error: result.error });
}

export async function saveReturnAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const result = await saveReturn(db, id, returnInput(form));
  back(id, result.ok ? { done: "Return details saved." } : { error: result.error });
}

/** "Check in" was pressed by mistake. */
export async function undoCheckInAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const result = await undoCheckIn(db, [id]);
  back(id, result.ok ? { done: "Undone: the bike is out again." } : { error: result.error });
}

export async function swapBikeAction(form: FormData) {
  const staff = await requireStaff();
  const id = String(form.get("id"));
  const result = await swapBike(db, id, {
    bikeId: text(form, "bikeId"),
    repairUntil: text(form, "repairUntil") || undefined,
    staffId: staff.id,
  });
  back(
    id,
    result.ok ? { done: `Swapped ${result.from} for ${result.to}.` } : { error: result.error },
  );
}

export async function recordPaymentAction(form: FormData) {
  const staff = await requireStaff();
  const id = String(form.get("id"));
  const result = await recordPayment(
    db,
    id,
    {
      amount: text(form, "amount"),
      method: text(form, "method"),
      purpose: text(form, "purpose"),
      paidOn: text(form, "paidOn"),
      note: text(form, "note"),
    },
    staff.id,
  );
  back(
    id,
    result.ok
      ? { done: `Payment recorded: ${formatVnd(result.amountVnd!)}.` }
      : { error: result.error },
  );
}

export async function cancelPaymentAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const result = await cancelPayment(db, text(form, "paymentId"));
  back(id, result.ok ? { done: "Payment crossed out." } : { error: result.error });
}

/** The agreed price of the whole rental; empty goes back to the usual price. */
export async function setPriceAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const typed = text(form, "price").trim();
  const amount = typed ? parseVnd(typed) : null;
  if (typed && amount === null) back(id, { error: VND_HINT });
  const ids = text(form, "ids").split(",").filter(Boolean).slice(0, 20);
  const result = await setAgreedPrice(db, ids, amount);
  if (!result.ok) back(id, { error: result.error });
  back(id, {
    done: amount === null ? "Agreed price removed." : `Agreed price saved: ${formatVnd(amount)}.`,
  });
}

/** Notes that the Workshop link was sent, then opens WhatsApp with it. */
export async function sendWorkshopAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const booking = await db.booking.findUnique({
    where: { id },
    include: { customer: { select: { phone: true } } },
  });
  if (!booking) back(id, { error: "Booking not found." });
  const message = staffMessage("workshop", {
    name: booking.customerName,
    reference: booking.reference,
    bikes: [],
    startDate: toIsoDate(booking.startDate),
    endDate: toIsoDate(booking.endDate),
    dropoffCity: booking.dropoffCity,
    depositVnd: booking.depositVnd,
    dueVnd: null,
    siteUrl: process.env.SITE_URL ?? "http://localhost:3000",
  });
  const link = whatsappTo(booking.customer?.phone ?? booking.customerPhone, message.text);
  if (!link) back(id, { error: "No WhatsApp number with a country code for this customer." });
  await db.booking.update({
    where: { id },
    data: { workshopSentAt: booking.workshopSentAt ?? new Date() },
  });
  redirect(link);
}

export async function cancelAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  if (form.get("confirm") !== "yes")
    back(id, { error: "Tick the box to confirm the cancellation." });
  const result = await cancelBooking(db, id);
  back(
    id,
    result.ok
      ? { done: "Booking cancelled. The bike is free again." }
      : { error: "This booking can't be cancelled any more." },
  );
}

/** The rental record: the Notion-like columns and the notes. */
export async function saveRecordAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const field = (name: string) => String(form.get(name) ?? "");
  await saveRentalRecord(db, id, {
    paid: field("paid"),
    transfer: field("transfer"),
    deposit: field("deposit"),
    insurance: field("insurance"),
    helmet: field("helmet"),
    notes: field("notes"),
    problems: field("problems"),
  });
  back(id, { done: "Rental record saved." });
}

/** Archives this booking (and the other bikes of the same rental, if any). */
export async function archiveBookingAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const ids = String(form.get("ids") ?? id)
    .split(",")
    .filter(Boolean)
    .slice(0, 20);
  const result = await archiveRental(db, ids);
  back(id, result.ok ? { done: "Rental moved to the archive." } : { error: result.error });
}

export async function unarchiveBookingAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const ids = String(form.get("ids") ?? id)
    .split(",")
    .filter(Boolean)
    .slice(0, 20);
  await unarchiveRental(db, ids);
  back(id, { done: "Rental taken out of the archive." });
}

/**
 * New dates, or "+N days" on the return date. With "group" ticked, the other
 * bikes of the same rental change too (all or none).
 */
export async function changeDatesAction(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const ids =
    form.get("group") === "yes"
      ? [
          id,
          ...String(form.get("ids") ?? "")
            .split(",")
            .filter(Boolean),
        ].slice(0, 20)
      : [id];
  let startDate = String(form.get("start") ?? "");
  let endDate = String(form.get("end") ?? "");
  const extend = Number(form.get("extend") ?? 0);
  if (Number.isInteger(extend) && extend > 0 && extend <= 60) {
    const booking = await db.booking.findUnique({ where: { id } });
    if (!booking) back(id, { error: "Booking not found." });
    startDate = toIsoDate(booking.startDate);
    endDate = toIsoDate(addDays(booking.endDate, extend));
  }
  const result = await changeDates(db, ids, { startDate, endDate });
  if (!result.ok) back(id, { error: result.error });

  const bikes = ids.length > 1 ? ` for the ${ids.length} bikes` : "";
  let done = `New dates${bikes}: ${formatDisplayDate(startDate)} to ${formatDisplayDate(endDate)} (${result.days} days).`;
  if (result.totalAfter !== result.totalBefore) {
    const more = result.balanceAfter - result.balanceBefore;
    done += ` Total ${formatVnd(result.totalAfter)} (was ${formatVnd(result.totalBefore)}): ${
      more >= 0 ? `${formatVnd(more)} more to collect` : `${formatVnd(-more)} less to collect`
    }.`;
  }
  back(id, { done });
}
