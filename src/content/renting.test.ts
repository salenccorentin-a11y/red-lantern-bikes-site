import { describe, expect, it } from "vitest";
import { faqFor } from "@/i18n";
import { FAQ } from "./faq";
import { rentingFor } from "./renting";

const VALUES = [
  "low",
  "lowUsd",
  "lowBike",
  "high",
  "highUsd",
  "highBike",
  "deposit",
  "feeLow",
  "feeHigh",
  "address",
  "hours",
];

describe("renting questions", () => {
  it("only uses values the page fills in", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const q of rentingFor(lang)!.questions) {
        for (const [, key] of q.answer.matchAll(/\{(\w+)\}/g)) expect(VALUES).toContain(key);
      }
    }
  });

  it("asks the same questions in English and French", () => {
    const ids = (lang: "en" | "fr") => rentingFor(lang)!.questions.map((q) => q.id);
    expect(ids("fr")).toEqual(ids("en"));
  });

  it("gives the same security deposit and minimum days as the FAQ", () => {
    for (const lang of ["en", "fr"] as const) {
      const faq = lang === "en" ? FAQ : faqFor(lang);
      const numbers = (text: string) => text.match(/\d+/g) ?? [];
      const faqText = (id: string) =>
        faq
          .find((f) => f.id === id)!
          .answer.join(" ")
          .replace(/\{\w+\}/g, "");
      const answer = (id: string) =>
        rentingFor(lang)!
          .questions.find((q) => q.id === id)!
          .answer.replace(/\{\w+\}/g, "");
      expect(numbers(faqText("security-deposit"))).toEqual(
        expect.arrayContaining(numbers(answer("deposit"))),
      );
      expect(numbers(faqText("one-way"))).toEqual(
        expect.arrayContaining(numbers(answer("one-way"))),
      );
    }
  });

  it("leaves licences to the FAQ (owner, 22 November 2026)", () => {
    for (const lang of ["en", "fr"] as const) {
      expect(JSON.stringify(rentingFor(lang))).not.toMatch(/licen[cs]e|permis/i);
    }
  });

  it("has no Korean or Vietnamese text until a native reader has checked it", () => {
    expect(rentingFor("ko")).toBeUndefined();
    expect(rentingFor("vi")).toBeUndefined();
  });
});
