"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useReducer, useRef } from "react";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import ui from "@/components/ui.module.css";
import {
  bookingHref,
  matchBikes,
  talkFirstMessage,
  type Answers,
  type BikeSlug,
  type Picks,
} from "@/content/bike-game";
import styles from "./BikeGame.module.css";
import { GameScreen } from "./GameScreen";
import { STOPS } from "./scenery";

// The "Choose your bike" game: four questions, a short ride through the places
// on the way, then three bikes that fit, to choose from. The scene is painted in code
// (scenery.ts, sprites.ts); everything people read or press is ordinary HTML,
// so it works with a keyboard and a screen reader.
//
// With "reduce motion" on, the ride is skipped and the scene stands still.

export type GameBike = {
  name: string;
  /** Gearbox and engine, e.g. "Automatic, 125cc". */
  facts: string;
  summary: string;
  page: string;
};

type Question = {
  [K in keyof Answers]: {
    key: K;
    title: string;
    options: { value: Answers[K]; label: string; hint?: string }[];
  };
}[keyof Answers];

const QUESTIONS: Question[] = [
  {
    key: "route",
    title: "Where are you going?",
    options: [
      { value: "saigon", label: "Saigon and day trips", hint: "Cu Chi, Can Gio, Vung Tau" },
      { value: "da-lat", label: "Da Lat", hint: "To the mountains and back" },
      { value: "da-nang", label: "Da Nang", hint: "One way from Saigon" },
      { value: "hanoi", label: "Hanoi", hint: "One way, the whole country" },
      { value: "enduro", label: "Enduro riding", hint: "Dirt, rivers and trails" },
    ],
  },
  {
    key: "rider",
    title: "How much have you ridden?",
    options: [
      { value: "never", label: "Never" },
      { value: "scooter", label: "Only scooters", hint: "Automatic, no gears" },
      { value: "gears", label: "Bikes with gears", hint: "A few times, or a while ago" },
      { value: "regular", label: "I ride regularly", hint: "For a year or more" },
    ],
  },
  {
    key: "people",
    title: "Who's riding?",
    options: [
      { value: "solo", label: "Just me" },
      { value: "two", label: "Two of us", hint: "On the same bike" },
    ],
  },
  {
    key: "bags",
    title: "How much luggage?",
    options: [
      { value: "light", label: "A backpack" },
      { value: "big", label: "Big bags", hint: "Strapped to the rack" },
    ],
  },
];

type State = {
  phase: "ask" | "ride" | "result";
  answers: Partial<Answers>;
  /** The place the ride has reached. */
  stop: number;
};

type Action =
  | { type: "answer"; answer: Partial<Answers>; ride: boolean }
  | { type: "back" }
  | { type: "stop"; stop: number }
  | { type: "arrive" }
  | { type: "restart" };

const START: State = { phase: "ask", answers: {}, stop: 0 };

function step(answers: Partial<Answers>): number {
  return QUESTIONS.filter((q) => answers[q.key]).length;
}

function complete(answers: Partial<Answers>): answers is Answers {
  return step(answers) === QUESTIONS.length;
}

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "answer": {
      const answers = { ...state.answers, ...action.answer };
      if (!complete(answers)) return { ...state, answers };
      // Nobody to ride with yet: straight to "talk to us".
      const ride = action.ride && matchBikes(answers) !== null;
      return { phase: ride ? "ride" : "result", answers, stop: 0 };
    }
    case "back": {
      const answers = { ...state.answers };
      delete answers[QUESTIONS[Math.max(0, step(answers) - 1)].key];
      return { phase: "ask", answers, stop: 0 };
    }
    case "stop":
      return { ...state, stop: action.stop };
    case "arrive":
      return { ...state, phase: "result" };
    case "restart":
      return START;
  }
}

export function BikeGame({ bikes }: { bikes: Record<BikeSlug, GameBike> }) {
  const [state, dispatch] = useReducer(reduce, START);
  const { phase, answers } = state;
  const at = step(answers);
  const picks = useMemo(() => (complete(answers) ? matchBikes(answers) : null), [answers]);

  // After each answer, move the reader to the new question or result.
  const game = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    if (game.current && game.current.getBoundingClientRect().top < 0) game.current.scrollIntoView();
  }, [phase, at]);

  const go = (action: Action) => {
    moved.current = true;
    dispatch(action);
  };

  return (
    <div
      ref={game}
      className={phase === "result" && picks ? `${styles.game} ${styles.wide}` : styles.game}
    >
      <GameScreen
        phase={phase}
        answers={answers}
        picks={picks}
        onStop={(stop) => dispatch({ type: "stop", stop })}
        onArrive={() => go({ type: "arrive" })}
      />
      <div className={styles.panel}>
        {phase === "ask" && (
          <Ask
            key={at}
            question={QUESTIONS[at]}
            at={at}
            heading={heading}
            onAnswer={(answer) =>
              go({
                type: "answer",
                answer,
                ride: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
              })
            }
            onBack={() => go({ type: "back" })}
          />
        )}
        {phase === "ride" && complete(answers) && (
          <Ride
            answers={answers}
            stop={state.stop}
            heading={heading}
            onSkip={() => go({ type: "arrive" })}
          />
        )}
        {phase === "result" && complete(answers) && (
          <>
            {picks ? (
              <Result picks={picks} answers={answers} bikes={bikes} heading={heading} />
            ) : (
              <TalkFirst answers={answers} heading={heading} />
            )}
            <div className={styles.again}>
              <button type="button" className={styles.quiet} onClick={() => go({ type: "back" })}>
                Back
              </button>
              <button
                type="button"
                className={styles.quiet}
                onClick={() => go({ type: "restart" })}
              >
                Start again
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

type HeadingRef = React.RefObject<HTMLHeadingElement | null>;

function Ask({
  question,
  at,
  heading,
  onAnswer,
  onBack,
}: {
  question: Question;
  at: number;
  heading: HeadingRef;
  onAnswer: (answer: Partial<Answers>) => void;
  onBack: () => void;
}) {
  return (
    <>
      <div className={styles.progress}>
        <span>
          Question {at + 1} of {QUESTIONS.length}
        </span>
        {at > 0 && (
          <button type="button" className={styles.quiet} onClick={onBack}>
            Back
          </button>
        )}
      </div>
      <h2 ref={heading} tabIndex={-1} className={styles.question}>
        {question.title}
      </h2>
      <ul className={styles.options}>
        {question.options.map((o) => (
          <li key={o.value}>
            <button
              type="button"
              className={styles.option}
              onClick={() => onAnswer({ [question.key]: o.value })}
              data-umami-event={at === 0 ? "Bike game: started" : undefined}
            >
              <span className={styles.label}>{o.label}</span>
              {o.hint && <span className={styles.hint}>{o.hint}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Ride({
  answers,
  stop,
  heading,
  onSkip,
}: {
  answers: Answers;
  stop: number;
  heading: HeadingRef;
  onSkip: () => void;
}) {
  return (
    <>
      <div className={styles.progress}>
        <span>On the road</span>
        <button type="button" className={styles.quiet} onClick={onSkip}>
          Skip the ride
        </button>
      </div>
      <h2 ref={heading} tabIndex={-1} className={styles.question}>
        Let&apos;s go!
      </h2>
      <ol className={styles.stops}>
        {STOPS[answers.route].map((s, i) => (
          <li
            key={i}
            className={i < stop ? styles.passed : i === stop ? styles.here : undefined}
            aria-current={i === stop ? "step" : undefined}
          >
            {s.name}
          </li>
        ))}
      </ol>
    </>
  );
}

function Result({
  picks,
  answers,
  bikes,
  heading,
}: {
  picks: Picks;
  answers: Answers;
  bikes: Record<BikeSlug, GameBike>;
  heading: HeadingRef;
}) {
  const three = picks.length === 3;
  return (
    <>
      <h2 ref={heading} tabIndex={-1} className={styles.question}>
        {three ? "Three bikes for your trip" : "Two bikes for your trip"}
      </h2>
      {!three && <p className={styles.note}>These are our two automatics that carry two people.</p>}
      <ul className={styles.picks}>
        {picks.map((slug) => {
          const bike = bikes[slug];
          return (
            <li key={slug} className={styles.pick}>
              <Link href={bike.page} className={styles.photoLink} tabIndex={-1} aria-hidden="true">
                <Image
                  src={`/bikes/${slug}.webp`}
                  alt=""
                  width={1200}
                  height={800}
                  sizes="130px"
                  className={styles.photo}
                />
              </Link>
              <div className={styles.about}>
                <h3 className={styles.bikeName}>
                  <Link href={bike.page}>{bike.name}</Link>
                </h3>
                <p className={styles.facts}>{bike.facts}</p>
                <p className={styles.summary}>{bike.summary}</p>
              </div>
              <Link
                href={bookingHref(slug, answers.route)}
                className={`${ui.primary} ${styles.book}`}
                aria-label={`Check dates and price for the ${bike.name}`}
                data-umami-event="Bike game: book"
                data-umami-event-bike={slug}
              >
                Check dates and price
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function talkReason({ route, rider }: Answers): string {
  if (rider === "scooter") return "Our enduro bikes all have gears and a clutch.";
  if (route === "enduro") return "Enduro is a hard way to start riding.";
  if (route === "saigon") return "Taking a passenger is a lot for your first time on a motorbike.";
  return "That's a big trip for your first time on a motorbike.";
}

function TalkFirst({ answers, heading }: { answers: Answers; heading: HeadingRef }) {
  return (
    <div className={styles.card}>
      <h2 ref={heading} tabIndex={-1} className={styles.talkTitle}>
        Let&apos;s talk first
      </h2>
      <p className={styles.talk}>
        {talkReason(answers)} Send us a message with your dates and we&apos;ll help you find what
        suits you.
      </p>
      <WhatsAppLink message={talkFirstMessage(answers)} />
    </div>
  );
}
