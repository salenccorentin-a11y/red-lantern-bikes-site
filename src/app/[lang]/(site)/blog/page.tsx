import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "@/app/(en)/(public)/content.module.css";
import { BlogList } from "@/components/BlogList";
import { PageHeader } from "@/components/PageHeader";
import { FRENCH_GUIDES } from "@/content/blog/fr";
import { guideAlternates } from "@/i18n/paths";
import { langFrom } from "@/i18n/route";
import { shareMetadata } from "@/seo/share";

// The French guides. The blog has no Korean or Vietnamese version: /ko/blog
// and /vi/blog are 404s (the menus there link to the English blog).
export const instant = false;

export async function generateMetadata(props: PageProps<"/[lang]/blog">): Promise<Metadata> {
  if ((await langFrom(props.params)) !== "fr") return {};
  return {
    alternates: guideAlternates("fr", "/blog"),
    ...shareMetadata({ path: "/blog", lang: "fr" }),
    title: { absolute: "Guides moto au Vietnam : itinéraires | Red Lantern Bikes" },
    description:
      "Des itinéraires à moto au Vietnam au départ de Saïgon : étapes, distances, durée et prix, par l'équipe de Red Lantern Bikes.",
  };
}

export default async function FrenchBlogPage(props: PageProps<"/[lang]/blog">) {
  if ((await langFrom(props.params)) !== "fr") notFound();
  return (
    <>
      <PageHeader
        title="Guides de voyage à moto"
        intro="Des itinéraires au départ de Saïgon et nos conseils pour choisir la moto, la saison et prendre la route."
      />
      <main className={styles.page}>
        <BlogList posts={FRENCH_GUIDES} lang="fr" />
        <p>
          <Link href="/blog" hrefLang="en">
            Voir tous nos guides en anglais
          </Link>
        </p>
      </main>
    </>
  );
}
