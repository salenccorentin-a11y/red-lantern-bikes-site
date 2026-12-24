"use client";

// The engine choice on a page shared by two models (NVX125/155): plain radio
// buttons in the booking card, whose prices follow through onChoose. Each
// engine's specifications sit elsewhere in the page, and CSS shows the ones of
// the checked button (.variants in bike.module.css). A link to the page with
// #<slug> (e.g. #yamaha-nvx155) opens on that engine.

import { useEffect } from "react";
import styles from "./EngineChoice.module.css";

export type EngineOption = { slug: string; label: string; detail: string };

export function EngineChoice({
  legend,
  options,
  chosen,
  onChoose,
}: {
  legend: string;
  options: EngineOption[];
  /** The slug of the engine shown. */
  chosen: string;
  onChoose: (slug: string) => void;
}) {
  const slugs = options.map((o) => o.slug).join(" ");
  // The engine in the address, if there is one.
  useEffect(() => {
    const slug = decodeURIComponent(window.location.hash.slice(1));
    if (slugs.split(" ").includes(slug)) onChoose(slug);
  }, [slugs, onChoose]);

  return (
    <fieldset className={styles.engines}>
      <legend className={styles.legend}>{legend}</legend>
      {options.map((o) => (
        <label key={o.slug} className={styles.engine} data-engine>
          <input
            type="radio"
            name="engine"
            value={o.slug}
            checked={o.slug === chosen}
            onChange={() => {
              onChoose(o.slug);
              // So the address can be shared and opens on this engine.
              window.history.replaceState(null, "", `#${o.slug}`);
            }}
          />
          <span className={styles.label}>{o.label}</span>
          <span className={styles.detail}>{o.detail}</span>
        </label>
      ))}
    </fieldset>
  );
}
