"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./BikePhotos.module.css";

export type BikePhoto = { src: string; alt: string; width: number; height: number };

/** The small photos under the big one on wider screens; the rest are behind "See all". */
const TILES = 4;

// The photos at the top of a bike's page. Phones: one wide frame you swipe
// through (native scrolling with snap points, so it feels like any photo app).
// Wider screens: the first photo big, up to four more under it, and all of
// them full size in a window. The photos themselves are rendered on the server
// and passed in, so the first one is in the page from the start (the fleet
// page's card photo grows into it).
export function BikePhotos({
  label,
  slides,
  photos,
  photoOf,
  showPhoto,
  seeAll,
  close,
}: {
  /** e.g. "Photos of the Honda XR150". */
  label: string;
  slides: React.ReactNode[];
  /** The same photos, for the full-size window. */
  photos: BikePhoto[];
  /** "Photo {n} of {total}", already in the page's language. */
  photoOf: string;
  /** "Show photo {n}". */
  showPhoto: string;
  /** "See all {n} photos", filled in. */
  seeAll: string;
  close: string;
}) {
  const track = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  // The full-size photos load the first time the window is opened.
  const [opened, setOpened] = useState(false);
  const openAt = useRef(0);
  const total = slides.length;
  const words = (text: string, n: number) =>
    text.replace("{n}", String(n)).replace("{total}", String(total));

  // Follow the swipe: the photo that fills most of the frame is the current one.
  useEffect(() => {
    const el = track.current;
    if (!el || total < 2) return;
    const onScroll = () => setCurrent(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [total]);

  function open(i: number) {
    openAt.current = i;
    setOpened(true);
    dialog.current?.showModal();
    // Once the photos are laid out, start at the one that was clicked.
    requestAnimationFrame(() =>
      dialog.current?.querySelectorAll("li")[openAt.current]?.scrollIntoView({ block: "center" }),
    );
  }

  return (
    <section className={styles.photos} aria-label={label}>
      <ul
        ref={track}
        className={styles.track}
        data-tiles={Math.min(total - 1, TILES)}
        // Scrollable with the arrow keys once focused.
        tabIndex={total > 1 ? 0 : undefined}
      >
        {slides.map((slide, i) => (
          <li key={i} className={styles.slide} aria-label={words(photoOf, i + 1)}>
            {slide}
            {/* Wider screens only: the whole photo opens the window. */}
            <button
              type="button"
              className={styles.open}
              aria-label={words(showPhoto, i + 1)}
              onClick={() => open(i)}
            />
          </li>
        ))}
      </ul>

      {total > 1 && (
        <span className={styles.count} aria-hidden="true">
          {current + 1} / {total}
        </span>
      )}
      {total > TILES + 1 && (
        <button type="button" className={styles.all} onClick={() => open(0)}>
          {seeAll}
        </button>
      )}

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={label}
        // A click beside the photos closes it, like Escape.
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest("img, button")) dialog.current?.close();
        }}
      >
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
          {close}
        </button>
        {opened && (
          <ul className={styles.full}>
            {photos.map((p) => (
              <li key={p.src}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  width={p.width}
                  height={p.height}
                  sizes="(max-width: 1000px) 94vw, 940px"
                />
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </section>
  );
}
