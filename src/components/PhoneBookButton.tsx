"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./PhoneBookButton.module.css";

// Phones: "Book a bike" at the right end of the WhatsApp bar, on long pages
// whose only booking button is at the top (home and one-way). It shows once
// that button, inside [data-book-top], has scrolled away, so there is one
// scarlet button on screen at a time.

export function PhoneBookButton({ href, label }: { href: string; label: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const top = document.querySelector("[data-book-top]");
    if (!top) return;
    const observer = new IntersectionObserver(([entry]) =>
      setOn(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0),
    );
    observer.observe(top);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.slot} data-book-button={on ? "on" : "off"}>
      <Link href={href} className={styles.button} data-umami-event="Book button in phone bar">
        {label}
      </Link>
    </div>
  );
}
