import Link from "next/link";
import { Suspense } from "react";
import { formatSaigonDateTime, toIsoDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { enquiryReply, whatsappTo } from "@/lib/staff-messages";
import { requireStaff } from "@/server/staff-session";
import { toggleHandledAction } from "./actions";
import styles from "../../staff.module.css";

const KIND: Record<string, string> = {
  TOUR: "Tour",
  REVERSE_ROUTE: "From Hanoi / Da Nang",
  GENERAL: "Question",
};

export default function EnquiriesPage(props: PageProps<"/staff/enquiries">) {
  return (
    <>
      <h1>Enquiries</h1>
      <Suspense fallback={<p className={styles.muted}>Loading enquiries…</p>}>
        <Enquiries searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Enquiries({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff();
  const { show } = await searchParams;
  const showAll = show === "all";
  const enquiries = await db.enquiry.findMany({
    where: showAll ? {} : { handledAt: null },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { handledBy: { select: { name: true } } },
  });

  return (
    <>
      <p>
        {showAll ? (
          <Link href="/staff/enquiries">Show open only</Link>
        ) : (
          <Link href="/staff/enquiries?show=all">Show handled ones too</Link>
        )}
      </p>
      {enquiries.length === 0 && <p className={styles.muted}>Nothing waiting. 🎉</p>}
      {enquiries.map((e) => {
        const whatsapp = whatsappTo(e.phone, enquiryReply(e.name));
        return (
          <article key={e.id} className={styles.panel} style={{ opacity: e.handledAt ? 0.6 : 1 }}>
            <h2>
              {e.name} <span className={styles.badge}>{KIND[e.kind]}</span>
              {e.topic && <span className={styles.muted}> · {e.topic}</span>}
            </h2>
            <p className={styles.muted}>
              {formatSaigonDateTime(e.createdAt)} · <a href={`mailto:${e.email}`}>{e.email}</a>
              {e.phone && <> · {e.phone}</>}
              {e.preferredStart && <> · from {toIsoDate(e.preferredStart)}</>}
              {e.riders && (
                <>
                  {" "}
                  · {e.riders} rider{e.riders === 1 ? "" : "s"}
                </>
              )}
            </p>
            <p style={{ whiteSpace: "pre-wrap" }}>{e.message}</p>
            <div className={styles.buttonRow}>
              {whatsapp && (
                <a className={styles.whatsapp} href={whatsapp} target="_blank" rel="noreferrer">
                  Reply on WhatsApp
                </a>
              )}
              <a
                className={styles.secondary}
                href={`mailto:${e.email}?subject=${encodeURIComponent("Your message to Red Lantern Bikes")}`}
              >
                Reply by email
              </a>
              {!e.handledAt && (
                <Link className={styles.secondary} href={`/staff/walk-in?enquiry=${e.id}`}>
                  Turn into booking
                </Link>
              )}
              <form action={toggleHandledAction}>
                <input type="hidden" name="id" value={e.id} />
                <input type="hidden" name="handled" value={e.handledAt ? "no" : "yes"} />
                {e.handledAt ? (
                  <span className={styles.muted}>
                    Handled by {e.handledBy?.name ?? "staff"} ·{" "}
                    <button className={styles.linkButton}>Reopen</button>
                  </span>
                ) : (
                  <button className={styles.secondary}>Mark as handled</button>
                )}
              </form>
            </div>
          </article>
        );
      })}
    </>
  );
}
