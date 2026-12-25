"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { bikesLeft, type Answers, type Picks } from "@/content/bike-game";
import styles from "./BikeGame.module.css";
import { Garage } from "./garage";
import { Pixels } from "./pixels";
import { bumpiness, drawLand, drawSplash, ROAD, STOPS } from "./scenery";
import { BIKE_SPRITE, drawBike, drawParkedBike } from "./sprites";

/** The picture is always this many pixels high; its width follows the screen. */
const HEIGHT = 116;
/** Frames per second: plenty for pixel art, and easy on a phone's battery. */
const FPS = 30;
const SECONDS_PER_LEG = 1.7;
/** Time at the last place before the result shows. */
const SECONDS_AT_END = 1;
/** Time to see the last bikes leave, and which ones stay, before the ride. */
const SECONDS_TO_SEE_PICKS = 2.2;
const DISSOLVE_SECONDS = 0.45;
/** Pixels of road a second. */
const SPEED = 95;

type Props = {
  phase: "ask" | "picked" | "ride" | "result";
  answers: Partial<Answers>;
  /** The bikes that fit: the first is ridden, all are parked at the end. */
  picks: Picks | null;
  onSetOff: () => void;
  onStop: (stop: number) => void;
  onArrive: () => void;
};

export function GameScreen({ phase, answers, picks, onSetOff, onStop, onArrive }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Kept from one answer to the next: the bikes move on from where they are.
  const garage = useRef<Garage | null>(null);
  const setOff = useEffectEvent(onSetOff);
  const reachStop = useEffectEvent(onStop);
  const arrive = useEffectEvent(onArrive);

  useEffect(() => {
    const el = canvas.current;
    const context = el?.getContext("2d");
    if (!el || !context) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { route, rider, people, bags } = answers;
    const onRoad = picks && route && rider && people && bags;
    const paint =
      onRoad && phase === "ride"
        ? ridePainter(
            route,
            [0, 1].map((turn) => drawBike(picks[0], rider, people, bags, turn)),
          )
        : onRoad && phase === "result"
          ? parkedPainter(route, picks)
          : garagePainter((garage.current ??= new Garage()), answers, !still);
    const stops = route ? STOPS[route].length : 0;
    const rideSeconds = stops * SECONDS_PER_LEG - SECONDS_PER_LEG + SECONDS_AT_END;

    let picture = new Pixels(1, HEIGHT);
    let spare = picture;
    const fit = () => {
      // No size while the page is hidden, after leaving it for another one.
      if (!el.clientWidth || !el.clientHeight) return;
      const width = Math.max(1, Math.round((el.clientWidth * HEIGHT) / el.clientHeight));
      if (width === picture.width) return;
      picture = new Pixels(width, HEIGHT);
      spare = new Pixels(width, HEIGHT);
      el.width = width;
      el.height = HEIGHT;
    };
    const show = (seconds: number) => {
      paint(picture, spare, seconds);
      context.putImageData(new ImageData(picture.rgba, picture.width, HEIGHT), 0, 0);
    };

    fit();
    show(0);
    const resize = new ResizeObserver(() => {
      fit();
      show(0);
    });

    const moving = phase === "ride" || (!still && !(phase === "result" && picks));
    if (!moving) {
      resize.observe(el);
      return () => resize.disconnect();
    }

    let frame = 0;
    let clock = 0;
    let last: number | null = null;
    let drawn = 0;
    let stop = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // A tab left in the background picks the ride up where it stopped.
      clock += Math.min(0.3, last === null ? 0 : (now - last) / 1000);
      last = now;
      if (clock - drawn < 1 / FPS - 0.004) return;
      drawn = clock;
      fit();
      show(clock);
      if (phase === "picked" && clock >= SECONDS_TO_SEE_PICKS) {
        cancelAnimationFrame(frame);
        setOff();
      }
      if (phase !== "ride") return;
      const reached = Math.min(stops - 1, Math.floor(clock / SECONDS_PER_LEG));
      if (reached !== stop) {
        stop = reached;
        reachStop(stop);
      }
      if (clock >= rideSeconds) {
        cancelAnimationFrame(frame);
        arrive();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, answers, picks]);

  // Decoration: the questions and the result say everything it shows.
  return <canvas ref={canvas} className={styles.screen} aria-hidden="true" />;
}

type Painter = (p: Pixels, spare: Pixels, seconds: number) => void;

/** Outside the shop: the bikes that still fit, and the people as they answer. */
function garagePainter(garage: Garage, answers: Partial<Answers>, animate: boolean): Painter {
  const crowd = answers.people === "two" ? 2 : answers.rider ? 1 : 0;
  garage.keep(bikesLeft(answers), crowd, animate);
  let last = 0;
  return (p, _spare, seconds) => {
    garage.paint(p, answers, seconds, seconds - last);
    last = seconds;
  };
}

function ridePainter(route: Answers["route"], bike: Pixels[]): Painter {
  const stops = STOPS[route];
  return (p, spare, seconds) => {
    const road = seconds * SPEED + 300;
    const at = Math.min(stops.length - 1, Math.floor(seconds / SECONDS_PER_LEG));
    drawLand(p, stops[at].land, road, seconds);
    // The next place fades in, in dots, just before the bike gets there.
    const left = (at + 1) * SECONDS_PER_LEG - seconds;
    if (at + 1 < stops.length && left < DISSOLVE_SECONDS) {
      drawLand(spare, stops[at + 1].land, road, seconds);
      p.dissolve(spare, 1 - left / DISSOLVE_SECONDS);
    }
    const { land } = stops[at];
    const bounce = Math.floor(seconds * 9) % 3 === 0 ? bumpiness(land) : 0;
    // Pulls away from the left, then holds a little left of the middle.
    const home = p.width * 0.46 - BIKE_SPRITE.width / 2;
    const x = home - Math.max(0, 1 - seconds / 0.9) ** 2 * (home + BIKE_SPRITE.width);
    const turn = Math.floor(seconds * 12) % 2;
    p.stamp(bike[turn], x, HEIGHT - ROAD + 14 - BIKE_SPRITE.ground - bounce);
    if (land === "river") drawSplash(p, Math.round(x), seconds);
  };
}

/** The end of the ride: the bikes to choose from, side by side. */
function parkedPainter(route: Answers["route"], picks: Picks): Painter {
  const { land } = STOPS[route][STOPS[route].length - 1];
  const bikes = picks.map(drawParkedBike);
  return (p) => {
    drawLand(p, land, 700, 0);
    // Each bike stands above its own card when the cards are in a row.
    const gap = Math.floor(p.width / bikes.length);
    const left = (p.width - gap * bikes.length) / 2;
    // A bike fills the 46 pixels from the 11th on of its 64-pixel picture.
    bikes.forEach((bike, i) =>
      p.stamp(bike, left + i * gap + (gap - 46) / 2 - 11, HEIGHT - ROAD + 14 - BIKE_SPRITE.ground),
    );
  };
}
