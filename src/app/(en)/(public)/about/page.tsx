import type { Metadata } from "next";
import Link from "next/link";
import { ADDRESS_LINE, BUSINESS, mapsLink } from "@/content/business";
import { PageHeader } from "@/components/PageHeader";
import { RiderWall } from "@/components/RiderWall";
import ui from "@/components/ui.module.css";
import saigonOpera from "../../../../../public/photos/saigon-opera.webp";
import styles from "../content.module.css";
import about from "./about.module.css";
import { shareMetadata } from "@/seo/share";

// Title kept from the old site.
export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  ...shareMetadata({ path: "/about" }),
  title: "About Us | Red Lantern Bikes",
  description:
    "Red Lantern Bikes is run by riders Phi and Coco in District 1, Saigon: well-kept bikes, local knowledge and help on the road wherever you are in Vietnam.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="About us"
        intro="A small team of riders in District 1, Saigon. We started Red Lantern to share the roads we love, and to give travellers a bike they can trust and someone to call when they need help."
        photo={{
          src: saigonOpera,
          alt: "A rider in front of Saigon's Opera House",
          position: "50% 35%",
        }}
      />
      <main>
        <div className={`${styles.page} ${about.grid}`}>
          <div className={styles.prose}>
            <h2>Who we are</h2>
            {BUSINESS.founders.map((f) => (
              <div key={f.name} className={about.person}>
                <h3>{f.name}</h3>
                <p className={styles.muted}>{f.role}</p>
                <p>{f.bio}</p>
              </div>
            ))}

            <h2>How we work</h2>
            <ul className={about.principles}>
              <li>
                <b>Bikes we&apos;d ride ourselves.</b> Every bike is serviced in our own shop.
              </li>
              <li>
                <b>Clear prices.</b> You see the full price before you book, with no hidden fees.
              </li>
              <li>
                <b>Help on the road.</b> Message us on WhatsApp from anywhere in Vietnam.
              </li>
              <li>
                <b>Local knowledge.</b> We&apos;ll help you plan a route that suits your time and
                your riding.
              </li>
            </ul>

            <h2>What we rent</h2>
            <p>
              Twelve models, from the Honda Wave Alpha, an easy semi-automatic for the city, to the
              Kawasaki Versys X300 for the length of the country. Each bike&apos;s page has its
              daily, weekly and monthly prices. <Link href="/bikes">See all bikes</Link>.
            </p>

            <h2>Where you can ride</h2>
            <p>
              Ride around Saigon and bring the bike back to the shop, or{" "}
              <Link href="/one-way">ride one-way</Link> and leave it in Da Nang or Hanoi. We bring
              it home, so you never ride back. Our <Link href="/blog/news-2">route guides</Link>{" "}
              cover the Mekong Delta, Da Lat, the coast to Da Nang, the road to Hanoi and the Ha
              Giang loop.
            </p>

            <h2>Included with every rental</h2>
            <ul>
              {BUSINESS.included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p>
              Questions before you book? Read our <Link href="/faq">FAQ</Link> or message us on
              WhatsApp.
            </p>
          </div>

          <aside className={`${styles.box} ${styles.boxMist}`}>
            <h2>Visit us</h2>
            <p>
              {ADDRESS_LINE}
              <br />
              {BUSINESS.hours}
            </p>
            <div className={ui.actions}>
              <Link href="/book" className={ui.primary}>
                Book a bike
              </Link>
              <a href={mapsLink()} target="_blank" rel="noopener" className={ui.ghostLight}>
                Open in Google Maps
              </a>
            </div>
          </aside>
        </div>

        <section className={`${ui.section} ${ui.sectionNight}`}>
          <div className={ui.container}>
            <h2 className={ui.sectionTitle}>Riders who set off from our shop</h2>
            <RiderWall />
          </div>
        </section>
      </main>
    </>
  );
}
