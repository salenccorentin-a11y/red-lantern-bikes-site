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
  type Pick,
} from "@/content/bike-game";
import styles from "./BikeGame.module.css";
import { GameScreen } from "./GameScreen";
import { STOPS } from "./scenery";

// The "Choose your bike" game: four questions, a short ride through the places
// on the way, then the two bikes that fit. The scene is painted in code
// (scenery.ts, sprites.ts); everything people read or press is ordinary HTML,
// so it works with a keyboard and a screen reader.
//
// With "reduce motion" on, the ride is skipped and the scene stands still.

export type GameBike = { name: string; summary: string; page: string };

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
      { value: "da-lat", label: "Da Lat", hint: "Up to the mountains and back" },
      { value: "da-nang", label: "Da Nang", hint: "One way from Saigon" },
      { value: "hanoi", label: "Hanoi", hint: "One way, the whole country" },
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
  const pick = useMemo(() => (complete(answers) ? matchBikes(answers) : null), [answers]);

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
    <div ref={game} className={styles.game}>
      <GameScreen
        phase={phase}
        answers={answers}
        bike={pick?.[0] ?? null}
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
            {pick ? (
              <Result pick={pick} answers={answers} bikes={bikes} heading={heading} />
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
  pick: [first, second],
  answers,
  bikes,
  heading,
}: {
  pick: Pick;
  answers: Answers;
  bikes: Record<BikeSlug, GameBike>;
  heading: HeadingRef;
}) {
  return (
    <div className={styles.card}>
      <p className={styles.kicker}>Your bike</p>
      <h2 ref={heading} tabIndex={-1} className={styles.bikeName}>
        {bikes[first].name}
      </h2>
      <Image
        src={`/bikes/${first}.webp`}
        alt={bikes[first].name}
        width={1200}
        height={800}
        sizes="(max-width: 600px) 80vw, 340px"
        className={styles.photo}
      />
      <p className={styles.summary}>{bikes[first].summary}</p>
      <div className={styles.actions}>
        <Link
          href={bookingHref(first, answers.route)}
          className={ui.primary}
          data-umami-event="Bike game: book"
          data-umami-event-bike={first}
        >
          Check dates and price
        </Link>
        <Link href={bikes[first].page} className={ui.link}>
          More about this bike
        </Link>
      </div>
      <div className={styles.second}>
        <Image
          src={`/bikes/${second}.webp`}
          alt=""
          width={1200}
          height={800}
          sizes="120px"
          className={styles.secondPhoto}
        />
        <p>
          Already booked on your dates? Take the{" "}
          <Link
            href={bookingHref(second, answers.route)}
            className={ui.link}
            data-umami-event="Bike game: book second bike"
            data-umami-event-bike={second}
          >
            {bikes[second].name}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

function TalkFirst({ answers, heading }: { answers: Answers; heading: HeadingRef }) {
  return (
    <div className={styles.card}>
      <h2 ref={heading} tabIndex={-1} className={styles.bikeName}>
        Let&apos;s talk first
      </h2>
      <p className={styles.summary}>
        {answers.route === "saigon"
          ? "Taking a passenger is a lot for your first time on a motorbike."
          : "That's a big trip for your first time on a motorbike."}{" "}
        Send us a message with your dates and we&apos;ll help you find what suits you.
      </p>
      <WhatsAppLink message={talkFirstMessage(answers)} />
    </div>
  );
}
