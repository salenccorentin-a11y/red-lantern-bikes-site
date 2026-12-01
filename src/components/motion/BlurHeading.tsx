"use client";

// A heading whose words arrive one after another, sliding down out of a blur.
// Adapted from React Bits "BlurText" (reactbits.dev, MIT + Commons Clause),
// cut down to the one effect the site uses:
// - it renders a real heading (h1, h2…) with plain words, so search engines
//   and screen readers read the sentence once, as it is written;
// - it uses Motion's light `m` elements (MotionProvider loads them);
// - when a visitor's device asks for reduced motion, MotionProvider drops the
//   slide and only the fade and blur remain.
import { m } from "motion/react";
import { Fragment, createElement } from "react";

const EASE_OUT = [0.33, 1, 0.68, 1] as const;

export function BlurHeading({
  text,
  as = "h1",
  className,
  stagger = 0.09,
  step = 0.35,
  blur = 10,
  distance = 36,
  startDelay = 0.1,
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  /** Seconds between one word and the next. */
  stagger?: number;
  /** Seconds for each half of a word's arrival. */
  step?: number;
  /** Starting blur, in pixels. */
  blur?: number;
  /** How far above its place each word starts, in pixels. */
  distance?: number;
  /** Seconds before the first word moves. */
  startDelay?: number;
}) {
  const words = text.split(" ");
  return createElement(
    as,
    { className },
    words.map((word, i) => (
      <Fragment key={i}>
        {i > 0 && " "}
        <m.span
          style={{ display: "inline-block", willChange: "transform, filter, opacity" }}
          initial={{ opacity: 0, filter: `blur(${blur}px)`, y: -distance }}
          animate={{
            opacity: [0, 0.5, 1],
            filter: [`blur(${blur}px)`, `blur(${blur / 2}px)`, "blur(0px)"],
            y: [-distance, distance / 10, 0],
          }}
          transition={{
            duration: step * 2,
            times: [0, 0.5, 1],
            ease: EASE_OUT,
            delay: startDelay + i * stagger,
          }}
        >
          {word}
        </m.span>
      </Fragment>
    )),
  );
}
