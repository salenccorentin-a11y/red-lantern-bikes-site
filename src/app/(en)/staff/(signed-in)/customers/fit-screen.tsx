"use client";

// "Fit to screen" on a computer: the whole rental table in one window, no
// scrolling up, down or sideways, ready for a screenshot. The table is as
// wide as the window and every size in it is in em, so this only has to find
// the biggest text size at which everything still fits in the window's height.

import { useLayoutEffect, useRef } from "react";

const MAX_PX = 15;
const MIN_PX = 7;
const BOTTOM_GAP = 8;

export function FitScreen({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fits = (px: number) => {
      el.style.fontSize = `${px}px`;
      return el.getBoundingClientRect().bottom <= window.innerHeight - BOTTOM_GAP;
    };
    const fit = () => {
      if (fits(MAX_PX)) return;
      let low = MIN_PX;
      let high = MAX_PX;
      while (high - low > 0.1) {
        const mid = (low + high) / 2;
        if (fits(mid)) low = mid;
        else high = mid;
      }
      el.style.fontSize = `${low}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    // Web fonts arriving late change line widths.
    document.fonts?.ready.then(fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div ref={box} className={className} data-fit-screen="">
      {children}
    </div>
  );
}
