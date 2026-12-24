import { describe, expect, it } from "vitest";
import { MAX_BIKES_ONLINE, bikeList, parseAlso } from "@/lib/bike-list";

describe("bikeList", () => {
  it("names one bike as it is", () => {
    expect(bikeList(["Honda XR150"])).toBe("Honda XR150");
  });

  it("counts bikes of the same model once", () => {
    expect(bikeList(["Honda XR150", "Honda Wave Alpha 110cc", "Honda XR150"])).toBe(
      "2 × Honda XR150, Honda Wave Alpha 110cc",
    );
  });
});

describe("parseAlso", () => {
  it("reads the other bikes of the address, chosen or not", () => {
    expect(parseAlso(null)).toEqual([]);
    expect(parseAlso("honda-xr150,-")).toEqual(["honda-xr150", null]);
  });

  it("never goes over the most bikes a request can have", () => {
    expect(parseAlso("-,-,-,-,-,-,-,-,-")).toHaveLength(MAX_BIKES_ONLINE - 1);
  });
});
