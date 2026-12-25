import { Suspense } from "react";
import { todayInSaigon } from "@/lib/dates";
import { db } from "@/lib/db";
import { loadCatalog } from "@/server/catalog";
import { bookingFromEnquiry } from "@/server/enquiries";
import { requireStaff } from "@/server/staff-session";
import { WalkInForm } from "./WalkInForm";
import styles from "../../staff.module.css";

export default function WalkInPage(props: PageProps<"/staff/walk-in">) {
  return (
    <>
      <h1>New walk-in booking</h1>
      <Suspense fallback={<p className={styles.muted}>Loading bikes…</p>}>
        <Loader searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Loader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff();
  const { enquiry } = await searchParams;
  const [catalog, bikes, prefill] = await Promise.all([
    loadCatalog(db),
    db.bike.findMany({
      where: { status: "ACTIVE" },
      orderBy: { plate: "asc" },
      select: { id: true, plate: true, modelId: true },
    }),
    typeof enquiry === "string" ? bookingFromEnquiry(db, enquiry) : null,
  ]);
  return (
    <WalkInForm
      // Another enquiry is another form: start again from its details.
      key={prefill?.enquiryId ?? "new"}
      catalog={catalog}
      bikes={bikes}
      today={todayInSaigon()}
      prefill={prefill}
    />
  );
}
