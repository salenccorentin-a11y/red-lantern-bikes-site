"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { bookingErrorMessage } from "@/lib/booking-messages";
import { VND_HINT, parseVnd } from "@/lib/rental-money";
import { reserveBikes } from "@/server/bookings";
import { markEnquiryHandled } from "@/server/enquiries";
import { setAgreedPrice } from "@/server/agreed-price";
import { requireStaff } from "@/server/staff-session";

/** Most bikes one walk-in can take at once. */
const MAX_BIKES = 10;

const bike = z.object({
  modelId: z.string().min(1, "Choose a bike model for each bike."),
  bikeId: z.string().optional(),
  // From the "bikes.<n>.addOn:<id>" selects: how many of each extra.
  addOns: z
    .array(z.object({ addOnId: z.string().min(1), quantity: z.number().int().min(1).max(5) }))
    .max(20),
});

const walkIn = z.object({
  bikes: z
    .array(bike)
    .min(1, "Add at least one bike.")
    .max(MAX_BIKES, `At most ${MAX_BIKES} bikes in one go.`),
  dropoffCity: z.enum(["SAIGON", "HANOI", "DA_NANG"]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a pick-up date."),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a drop-off date."),
  name: z.string().trim().min(2, "Enter the customer's name.").max(100),
  phone: z.string().trim().max(40).optional(),
  email: z.union([z.email("Check the email address."), z.literal("")]).optional(),
  note: z.string().trim().max(1000).optional(),
});

export type WalkInState = { error?: string };

/** The bike lines of the form: fields named "bikes.<n>.modelId", "bikes.<n>.bikeId", "bikes.<n>.addOn:<id>". */
function readBikes(form: FormData) {
  const lines = new Map<
    number,
    { modelId?: string; bikeId?: string; addOns: { addOnId: string; quantity: number }[] }
  >();
  for (const [key, raw] of form.entries()) {
    const match = /^bikes\.(\d+)\.(.+)$/.exec(key);
    if (!match || typeof raw !== "string") continue;
    const n = Number(match[1]);
    const line = lines.get(n) ?? { addOns: [] };
    lines.set(n, line);
    const field = match[2];
    if (field === "modelId") line.modelId = raw;
    else if (field === "bikeId") line.bikeId = raw || undefined;
    else if (field.startsWith("addOn:") && Number(raw) > 0) {
      line.addOns.push({ addOnId: field.slice("addOn:".length), quantity: Number(raw) });
    }
  }
  return [...lines.entries()].sort(([a], [b]) => a - b).map(([, line]) => line);
}

export async function createWalkIn(_previous: WalkInState, form: FormData): Promise<WalkInState> {
  const staff = await requireStaff();
  const parsed = walkIn.safeParse({
    bikes: readBikes(form),
    dropoffCity: form.get("dropoffCity"),
    startDate: form.get("startDate"),
    endDate: form.get("endDate"),
    name: form.get("name"),
    phone: form.get("phone") || undefined,
    email: form.get("email") || undefined,
    note: form.get("note") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const input = parsed.data;
  const typedPrice = String(form.get("price") ?? "").trim();
  const price = typedPrice ? parseVnd(typedPrice) : null;
  if (typedPrice && price === null) return { error: `Agreed price: ${VND_HINT}` };

  const chosen = input.bikes.flatMap((b) => (b.bikeId ? [b.bikeId] : []));
  if (new Set(chosen).size < chosen.length) {
    return { error: "The same bike is chosen twice. Pick a different plate for each bike." };
  }

  const result = await reserveBikes(
    db,
    {
      source: "WALK_IN",
      pickupCity: "SAIGON",
      dropoffCity: input.dropoffCity,
      startDate: input.startDate,
      endDate: input.endDate,
      customer: {
        name: input.name,
        phone: input.phone,
        email: input.email || undefined,
        note: input.note,
      },
      createdById: staff.id,
    },
    input.bikes,
  );

  if (!result.ok) {
    const several = input.bikes.length > 1;
    const failed = input.bikes[result.index];
    let message: string;
    if (result.error.code === "NO_BIKE_AVAILABLE") {
      message = failed.bikeId
        ? "That bike is booked or blocked on some of those days. Pick another bike or leave it on 'any free bike'."
        : "No bike of this model is free on those days.";
    } else {
      message = bookingErrorMessage(result.error);
    }
    // Dates and drop-off are the same for every bike; the rest is about one bike.
    const aboutOneBike = [
      "NO_BIKE_AVAILABLE",
      "MODEL_NOT_FOUND",
      "ADD_ON_NOT_FOUND",
      "TOO_MANY_ADD_ON",
    ];
    if (several && aboutOneBike.includes(result.error.code)) {
      message = `Bike ${result.index + 1}: ${message} Nothing was booked.`;
    }
    return { error: message };
  }
  const done =
    result.bookingIds.length > 1
      ? `Walk-in booking created: ${result.bookingIds.length} bikes.`
      : "Walk-in booking created.";
  const message = new URLSearchParams({ done });
  if (price !== null) {
    const priced = await setAgreedPrice(db, result.bookingIds, price);
    if (!priced.ok) message.set("error", `The agreed price wasn't saved. ${priced.error}`);
  }
  const enquiryId = form.get("enquiryId");
  if (typeof enquiryId === "string" && enquiryId) {
    // The booking exists already: a deleted enquiry mustn't hide it.
    await markEnquiryHandled(db, enquiryId, staff.id, true).catch(() => {});
    revalidatePath("/staff", "layout");
  }
  redirect(`/staff/bookings/${result.bookingIds[0]}?${message}`);
}
