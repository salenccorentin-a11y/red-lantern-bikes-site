"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { markEnquiryHandled } from "@/server/enquiries";
import { requireStaff } from "@/server/staff-session";

export async function toggleHandledAction(form: FormData) {
  const staff = await requireStaff();
  await markEnquiryHandled(db, String(form.get("id")), staff.id, form.get("handled") === "yes");
  // The menu shows how many are waiting.
  revalidatePath("/staff", "layout");
  redirect("/staff/enquiries");
}
