"use client";

import { useEffect, useRef } from "react";
import type { Messages } from "@/i18n/messages/en";
import styles from "./OneWayTrips.module.css";

// The 3D relief map of the one-way section (test branch, 2026-12-23). It lies
// over the flat map (OneWayMap), which stays in the page as the fallback.
//
// - Nothing is downloaded until the visitor scrolls, touches or moves the mouse,
//   and the section is about to come on screen: about 0.4 MB (three.js, shared
//   with the Workshop, and public/relief). On phones the section starts on the
//   first screen, and building the map while the page opened made it slow to
//   answer (24 December 2026).
// - The flat map stays, and nothing loads, with reduced motion, with the
//   phone's data saver, or when the browser cannot draw in 3D.
// - The film plays once and never holds the page: the visitor scrolls on at
//   their own speed (owner, 2026-11-22). It pauses when off screen.
//
// public/relief is generated in the content studio (relief_vietnam.py). The
// road in it is simplified on purpose: the detailed route map is for renters.

const FILES = ["/workshop/three.min.js", "/relief/donnees.js", "/relief/carte-relief.js"];
const SIGNS_OF_LIFE = ["scroll", "pointermove", "pointerdown", "keydown"] as const;
const NIGHT = "#0c2270"; // --night, and the sea in public/relief/sol.webp

// Seconds at which the road reaches each town.
const FILM = {
  duree: 16.5,
  jalons: [
    { ville: "saigon", t: 1.2 },
    { ville: "da-lat", t: 3.4 },
    { ville: "nha-trang", t: 4.8 },
    { ville: "da-nang", t: 8.4, pause: 0.5 },
    { ville: "phong-nha", t: 11.2 },
    { ville: "hanoi", t: 14.2 },
  ],
};

type View = { route: number; suivi: number; az: number; elev: number; t: number; tete?: number };
type Relief = {
  poser(view: View): void;
  film(film: typeof FILM): (t: number) => View;
  taille(width: number, height: number, dpr: number): void;
  liberer(): void;
  villes: { en: string; f: number }[];
  kmTotal: number;
};
declare global {
  interface Window {
    CarteRelief?: { creer(options: Record<string, unknown>): Promise<Relief> };
  }
}

const scripts = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  let loading = scripts.get(src);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => {
        scripts.delete(src);
        el.remove();
        reject(new Error(`Could not load ${src}`));
      };
      document.head.append(el);
    });
    scripts.set(src, loading);
  }
  return loading;
}

function canShow3d(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return false;
  const gl = document.createElement("canvas").getContext("webgl");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

export function ReliefMap({ labels }: { labels: Messages["oneWay"]["relief"] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const section = el?.closest<HTMLElement>("[data-oneway]");
    if (!el || !section || !canShow3d()) return;

    let cancelled = false;
    let stop: (() => void) | undefined;
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        // The section's own text must not wait for any of this.
        start(el, section, labels, () => cancelled)
          .then((end) => {
            if (cancelled) end?.();
            else stop = end;
          })
          // Offline, blocked or out of memory: the flat map is still there.
          .catch(() => delete el.dataset.ready);
      },
      { rootMargin: "200px" },
    );
    const wake = () => {
      SIGNS_OF_LIFE.forEach((type) => removeEventListener(type, wake));
      near.observe(el);
    };
    // Already scrolled: back to this page, or a link into the middle of it.
    if (scrollY > 0) wake();
    else SIGNS_OF_LIFE.forEach((type) => addEventListener(type, wake, { passive: true }));

    return () => {
      cancelled = true;
      SIGNS_OF_LIFE.forEach((type) => removeEventListener(type, wake));
      near.disconnect();
      stop?.();
    };
  }, [labels]);

  return (
    <div ref={root} className={styles.relief}>
      <div className={styles.reliefScene} data-scene aria-hidden="true" />
      <div className={styles.reliefBar}>
        <button type="button" className={styles.reliefPlay} data-play aria-label={labels.play}>
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path data-icon="play" d="M5 2.6v14.8L17.5 10z" />
            <path data-icon="pause" d="M4 3h4.4v14H4zM11.6 3H16v14h-4.4z" />
          </svg>
        </button>
        <input
          type="range"
          min={0}
          max={1000}
          defaultValue={0}
          className={styles.reliefRange}
          aria-label={labels.position}
        />
        <output className={styles.reliefKm}>0 km</output>
      </div>
    </div>
  );
}

async function start(
  el: HTMLElement,
  section: HTMLElement,
  labels: { play: string; pause: string },
  cancelled: () => boolean,
): Promise<(() => void) | undefined> {
  const scene = el.querySelector<HTMLElement>("[data-scene]")!;
  const play = el.querySelector<HTMLButtonElement>("[data-play]")!;
  const range = el.querySelector("input")!;
  const km = el.querySelector("output")!;

  await Promise.all(FILES.map(loadScript));
  if (cancelled() || !window.CarteRelief) return;

  // Fresh elements each time: a canvas cannot get a second 3D context.
  const canvas = document.createElement("canvas");
  const names = document.createElement("div");
  scene.replaceChildren(canvas, names);
  const phone = innerWidth < 900;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const map = await window.CarteRelief.creer({
    canvas,
    calque: names,
    textures: { vietnam: "/relief/vietnam.webp", sol: "/relief/sol.webp" },
    langue: "en",
    fond: NIGHT,
    souffler: true, // set up in small steps, so scrolling stays smooth
    pas: phone ? 2 : 1,
    dpr,
    largeurSuivi: 4,
    marges: { haut: 0.07, bas: 0.13, gauche: 0.03, droite: 0.19 },
    priorite: ["da-lat", "nha-trang", "phong-nha", "hue"],
  });
  if (cancelled()) {
    map.liberer();
    return;
  }

  const film = map.film(FILM);
  // The cards beside the map light up when the road reaches their city.
  const cards = [...section.querySelectorAll<HTMLElement>("li[data-place]")].map((card) => ({
    card,
    at: map.villes.find((v) => v.en === card.dataset.place)?.f ?? 0,
  }));

  let t = 0;
  let playing = false;
  let seek: number | null = null; // the slider's place, when it is in charge
  let turn = 0;
  let tilt = 0;
  let onScreen = false;
  let frame = 0;
  let last = 0;

  const draw = () => {
    const view: View =
      seek === null ? film(t) : { route: seek, suivi: 0, az: 0, elev: 0, t: 0, tete: 1 };
    map.poser({ ...view, az: view.az + turn, elev: tilt });
    km.textContent = `${(Math.floor((view.route * map.kmTotal) / 10) * 10).toLocaleString("en")} km`;
    range.setAttribute("aria-valuetext", km.textContent);
    if (seek === null) range.value = String(Math.round(view.route * 1000));
    for (const { card, at } of cards) card.classList.toggle(styles.lit, view.route >= at - 0.004);
  };
  const setPlaying = (on: boolean) => {
    playing = on;
    el.toggleAttribute("data-playing", on);
    play.setAttribute("aria-label", on ? labels.pause : labels.play);
  };
  const tick = (now: number) => {
    frame = 0;
    const step = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing) {
      t = Math.min(FILM.duree, t + step);
      if (t === FILM.duree) setPlaying(false);
    }
    draw();
    if (playing && onScreen) request();
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const run = () => {
    if (t >= FILM.duree) t = 0;
    seek = null;
    last = performance.now();
    setPlaying(true);
    request();
  };

  const off = new AbortController();
  const { signal } = off;
  play.addEventListener("click", () => (playing ? setPlaying(false) : run()), { signal });
  range.addEventListener(
    "input",
    () => {
      setPlaying(false);
      seek = Number(range.value) / 1000;
      t = FILM.duree;
      request();
    },
    { signal },
  );

  // Drag to turn. A vertical swipe still scrolls the page (touch-action).
  let grab: { x: number; y: number; turn: number; tilt: number } | null = null;
  const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
  scene.addEventListener(
    "pointerdown",
    (e) => {
      grab = { x: e.clientX, y: e.clientY, turn, tilt };
      scene.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  scene.addEventListener(
    "pointermove",
    (e) => {
      if (!grab) return;
      turn = clamp(grab.turn - (e.clientX - grab.x) * 0.16, 28);
      if (e.pointerType === "mouse") tilt = clamp(grab.tilt + (e.clientY - grab.y) * 0.18, 28);
      request();
    },
    { signal },
  );
  const release = () => {
    grab = null;
  };
  scene.addEventListener("pointerup", release, { signal });
  scene.addEventListener("pointercancel", release, { signal });
  // The browser took the 3D away (low memory): back to the flat map.
  canvas.addEventListener("webglcontextlost", () => end(), { signal });

  const resize = new ResizeObserver(() => {
    if (!scene.clientWidth) return;
    map.taille(scene.clientWidth, scene.clientHeight, dpr);
    request();
  });
  resize.observe(scene);

  let played = false;
  const seen = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (!onScreen) return;
      last = performance.now();
      if (played) request();
      else {
        played = true;
        run();
      }
    },
    { threshold: 0.4 },
  );
  seen.observe(scene);

  let ended = false;
  function end() {
    if (ended) return;
    ended = true;
    off.abort();
    resize.disconnect();
    seen.disconnect();
    cancelAnimationFrame(frame);
    delete el.dataset.ready;
    delete section.dataset.relief;
    for (const { card } of cards) card.classList.add(styles.lit);
    map.liberer();
    scene.replaceChildren();
  }

  map.taille(scene.clientWidth, scene.clientHeight, dpr);
  draw();
  el.dataset.ready = "";
  section.dataset.relief = "";
  return end;
}
