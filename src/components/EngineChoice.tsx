"use client";

// The engine choice on a page shared by two models (NVX125/155): plain radio
// buttons. Each engine's facts, prices and booking button sit beside it in
// the page, and CSS shows the ones of the checked button (.variants in
// bike.module.css), so it works before the page's scripts load. A link to
// the page with #<slug> (e.g. #yamaha-nvx155) opens on that engine.

import { useEffect, useRef } from "react";
import bike from "@/app/(en)/(public)/bikes/[slug]/bike.module.css";

export type EngineOption = { slug: string; label: string; detail: string };

export function EngineChoice({ legend, options }: { legend: string; options: EngineOption[] }) {
  const ref = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    const slug = decodeURIComponent(window.location.hash.slice(1));
    if (!slug) return;
    const input = ref.current?.querySelector<HTMLInputElement>(
      `input[value="${CSS.escape(slug)}"]`,
    );
    if (input) input.checked = true;
  }, []);

  return (
    <fieldset ref={ref} className={bike.engines}>
      <legend className={bike.enginesLegend}>{legend}</legend>
      {options.map((o, i) => (
        <label key={o.slug} className={bike.engine}>
          <input
            type="radio"
            name="engine"
            value={o.slug}
            defaultChecked={i === 0}
            // So the address can be shared and opens on this engine.
            onChange={() => window.history.replaceState(null, "", `#${o.slug}`)}
          />
          <span className={bike.engineLabel}>{o.label}</span>
          <span className={bike.engineDetail}>{o.detail}</span>
        </label>
      ))}
    </fieldset>
  );
}
