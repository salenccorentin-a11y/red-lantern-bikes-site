import { describe, expect, it } from "vitest";
import { bikeNames, messagesFor, whatsappTo, type MessageData } from "@/lib/staff-messages";

const data: MessageData = {
  name: "Anna Smith",
  reference: "RL-TEST",
  bikes: ["Honda XR150", "Honda XR150"],
  startDate: "2026-12-28",
  endDate: "2027-01-10",
  dropoffCity: "SAIGON",
  depositVnd: 1_000_000,
  dueVnd: 4_000_000,
  siteUrl: "https://example.com",
};
const text = (status: string, late: boolean, id: string, over: Partial<MessageData> = {}) =>
  messagesFor(status, late, { ...data, ...over }).find((m) => m.id === id)?.text ?? "";

describe("whatsappTo", () => {
  it("needs a number with its country code", () => {
    expect(whatsappTo("+44 7700 900123", "Hi & bye")).toBe(
      "https://wa.me/447700900123?text=Hi%20%26%20bye",
    );
    expect(whatsappTo("0382 123 456", "Hi")).toBeNull();
    expect(whatsappTo(null, "Hi")).toBeNull();
  });
});

describe("messagesFor", () => {
  it("offers what fits the state of the booking", () => {
    const ids = (status: string, late = false) => messagesFor(status, late, data).map((m) => m.id);
    expect(ids("CONFIRMED")).toEqual(["deposit", "pickup", "workshop"]);
    expect(ids("CHECKED_OUT")).toEqual(["workshop", "return"]);
    expect(ids("CHECKED_OUT", true)).toEqual(["workshop", "late"]);
    expect(ids("COMPLETED")).toEqual([]);
  });
  it("fills in the bikes, the date and what's left to pay", () => {
    const pickup = text("CONFIRMED", false, "pickup");
    expect(pickup).toContain("Hi Anna!");
    expect(pickup).toContain("2 × Honda XR150");
    expect(pickup).toContain("Left to pay: ");
    expect(text("CONFIRMED", false, "pickup", { dueVnd: null })).not.toContain("Left to pay");
    expect(text("CONFIRMED", false, "pickup", { dueVnd: 0 })).not.toContain("Left to pay");
  });
  it("gives the drop-off hours for a one-way trip only", () => {
    expect(text("CHECKED_OUT", false, "return")).not.toContain("4pm");
    expect(text("CHECKED_OUT", false, "return", { dropoffCity: "HANOI" })).toContain(
      "Hanoi takes bikes back between 9am and 4pm",
    );
  });
  it("links to the Workshop", () => {
    expect(text("CHECKED_OUT", false, "workshop")).toContain("https://example.com/workshop");
  });
});

describe("bikeNames", () => {
  it("lists different bikes in words", () => {
    expect(bikeNames(["A"])).toBe("A");
    expect(bikeNames(["A", "B", "A"])).toBe("2 × A and B");
  });
});
