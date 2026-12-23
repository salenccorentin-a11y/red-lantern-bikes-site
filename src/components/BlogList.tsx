import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { formatDisplayDate } from "@/lib/dates";
import styles from "@/app/(en)/(public)/content.module.css";

type ListedPost = { path: string; title: string; cover?: string | null; date?: string | null };

export function BlogList({
  posts,
  lang = "en",
  titleAs: Title = "h2",
}: {
  posts: ListedPost[];
  lang?: Locale;
  /** "h3" when the list sits under a section title (the home page). */
  titleAs?: "h2" | "h3";
}) {
  return (
    <div className={styles.cards}>
      {posts.map((p) => (
        <Link key={p.path} href={p.path} className={styles.card}>
          {p.cover && (
            <Image
              src={p.cover}
              alt=""
              width={600}
              height={400}
              sizes="(max-width: 700px) 100vw, 360px"
              className={styles.cardPhoto}
            />
          )}
          <span className={styles.cardBody}>
            <Title className={styles.cardTitle}>{p.title}</Title>
            {p.date && <p className={styles.cardText}>{formatDisplayDate(p.date, lang)}</p>}
          </span>
        </Link>
      ))}
    </div>
  );
}
