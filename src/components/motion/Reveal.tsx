"use client";

// Content that rises and fades in the first time it scrolls into view.
// Adapted from React Bits "AnimatedContent" (reactbits.dev, MIT + Commons
// Clause), with three changes for this site:
// - nothing is hidden in the HTML: the page reads in full without JavaScript,
//   and search engines see every word;
// - anything already on screen when the page opens is left alone (no flicker);
// - a device that asks for reduced motion gets no animation at all.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

export function Reveal({
  children,
  as = "div",
  className,
  distance = 40,
  duration = 0.8,
  blur = 0,
  stagger = 0,
}: {
  children: React.ReactNode;
  /** The element to render: "ul" when the children are list items. */
  as?: "div" | "ul";
  className?: string;
  /** How far below its place it starts, in pixels. */
  distance?: number;
  /** Seconds. */
  duration?: number;
  /** Starting blur, in pixels (0 for none). */
  blur?: number;
  /** Seconds between children: when set, each child arrives in turn. */
  stagger?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen when the page opens: leave it as it is.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    const ctx = gsap.context(() => {
      const targets = stagger > 0 && el.children.length ? Array.from(el.children) : [el];
      gsap.set(targets, {
        opacity: 0,
        y: distance,
        ...(blur > 0 && { filter: `blur(${blur}px)` }),
      });
      ScrollTrigger.create({
        trigger: el,
        start: "top 88%",
        once: true,
        onEnter: () =>
          gsap.to(targets, {
            opacity: 1,
            y: 0,
            ...(blur > 0 && { filter: "blur(0px)" }),
            duration,
            ease: "power3.out",
            stagger: stagger > 0 ? stagger : undefined,
            // Hand the element back to its own styles (hover lifts and so on).
            clearProps: "transform,filter,opacity",
          }),
      });
    }, el);
    return () => ctx.revert();
  }, [distance, duration, blur, stagger]);

  return as === "ul" ? (
    <ul ref={ref as React.RefObject<HTMLUListElement>} className={className}>
      {children}
    </ul>
  ) : (
    <div ref={ref as React.RefObject<HTMLDivElement>} className={className}>
      {children}
    </div>
  );
}
