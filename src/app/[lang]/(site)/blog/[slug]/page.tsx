import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import blogStyles from "@/app/(en)/(public)/blog/[blog]/[post]/post.module.css";
import styles from "@/app/(en)/(public)/content.module.css";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { BlogPostingData, BreadcrumbData } from "@/components/StructuredData";
import { BUSINESS } from "@/content/business";
import { FRENCH_GUIDES, findFrenchGuide } from "@/content/blog/fr";
import { guideAlternates } from "@/i18n/paths";
import { langFrom } from "@/i18n/route";
import { formatDisplayDate } from "@/lib/dates";
import { shareMetadata } from "@/seo/share";

// A French guide. Built ahead of time; anything else is a real 404.
export const instant = false;

export function generateStaticParams() {
  return FRENCH_GUIDES.map((g) => ({ lang: "fr", slug: g.slug }));
}

async function guideFrom(params: Promise<{ lang: string; slug: string }>) {
  const lang = await langFrom(params);
  return lang === "fr" ? findFrenchGuide((await params).slug) : undefined;
}

export async function generateMetadata(props: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const guide = await guideFrom(props.params);
  if (!guide) return {};
  return {
    title: { absolute: guide.metaTitle },
    description: guide.metaDescription,
    alternates: guideAlternates("fr", guide.english),
    ...shareMetadata({
      path: guide.english,
      lang: "fr",
      images: [{ url: guide.cover }],
      article: { publishedTime: guide.date },
    }),
  };
}

export default async function FrenchGuidePage(props: PageProps<"/[lang]/blog/[slug]">) {
  const guide = await guideFrom(props.params);
  if (!guide) notFound();
  return (
    <ReadingProgress trip={guide.trip}>
      <main className={styles.page}>
        <BlogPostingData
          title={guide.title}
          description={guide.metaDescription}
          path={guide.path}
          image={guide.cover}
          date={guide.date}
          lang="fr"
        />
        <BreadcrumbData
          items={[
            { name: BUSINESS.name, path: "/fr" },
            { name: "Guides", path: "/fr/blog" },
            { name: guide.title, path: guide.path },
          ]}
        />
        <article className={blogStyles.article}>
          <p>
            <Link href="/fr/blog" className={styles.back}>
              Tous les guides
            </Link>
          </p>
          <h1>{guide.title}</h1>
          <p className={styles.muted}>{formatDisplayDate(guide.date, "fr")}</p>
          <Image
            src={guide.cover}
            alt=""
            width={1200}
            height={630}
            priority
            sizes="(max-width: 760px) 100vw, 720px"
            className={blogStyles.cover}
          />
          {/* Written by us in src/content/blog/fr.ts, so it's safe as HTML. */}
          <div className={blogStyles.body} dangerouslySetInnerHTML={{ __html: guide.html }} />
          <div className={styles.actions}>
            <Link href="/fr/book" className={styles.primary}>
              Réserver une moto
            </Link>
            <Link href="/fr/one-way" className={styles.secondary}>
              Allers simples
            </Link>
          </div>
        </article>
      </main>
    </ReadingProgress>
  );
}
