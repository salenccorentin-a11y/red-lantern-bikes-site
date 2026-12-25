import type { Metadata } from "next";
import { Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import { BikeGame, type GameBike } from "@/components/bikegame/BikeGame";
import ui from "@/components/ui.module.css";
import { GAME_BIKES, type BikeSlug } from "@/content/bike-game";
import { BIKE_CONTENT, BIKE_FACTS, pageSlug } from "@/content/bikes";
import { shareMetadata } from "@/seo/share";
import styles from "./choose-your-bike.module.css";

// "Choose your bike", in English only for now (owner, 2026-12-23). No prices
// here: they live in the staff settings and show on the booking page.

const PATH = "/choose-your-bike";
const TITLE = "Which Motorbike Should You Rent in Vietnam? | Red Lantern Bikes";
const DESCRIPTION =
  "Tell us where you're riding, how much you've ridden and what you're carrying. Take a short 8-bit ride through Vietnam and see which of our bikes fit your trip.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...shareMetadata({
    path: PATH,
    images: [
      {
        url: "/share/choose-your-bike.png",
        width: 1200,
        height: 630,
        alt: "Pixel art of two people on a motorbike riding along a beach with palm trees",
      },
    ],
  }),
};

// Only on this page, for the game's own words (docs/design.md).
const pixel = Pixelify_Sans({
  variable: "--font-pixel",
  subsets: ["latin"],
  display: "swap",
});

const bikes = Object.fromEntries(
  Object.entries(GAME_BIKES).map(([slug, name]): [string, GameBike] => {
    const page = pageSlug(slug);
    const { gearbox, engineCc } = BIKE_FACTS[slug];
    const gears = { automatic: "Automatic", "semi-automatic": "Semi-automatic", manual: "Manual" };
    const facts = [gearbox && gears[gearbox.type], engineCc && `${engineCc}cc`];
    return [
      slug,
      {
        name,
        facts: facts.filter(Boolean).join(", "),
        summary: BIKE_CONTENT[page].summary,
        page: `/bikes/${page}`,
      },
    ];
  }),
) as Record<BikeSlug, GameBike>;

export default function ChooseYourBikePage() {
  return (
    <main className={`${ui.sectionMist} ${pixel.variable}`}>
      <div className={styles.page}>
        <h1 className={styles.title}>Which bike is right for you?</h1>
        <p className={styles.intro}>
          {Object.keys(GAME_BIKES).length} bikes are waiting. Which ones will stay?
        </p>
        <BikeGame bikes={bikes} />
        <p className={styles.after}>
          Rather look for yourself?{" "}
          <Link href="/bikes" className={ui.link}>
            See all our bikes
          </Link>
        </p>
      </div>
    </main>
  );
}
