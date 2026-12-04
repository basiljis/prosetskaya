import { describe, expect, it } from "vitest";
import { EMPTY_SIZE, matchesColors, matchesDimensions } from "./designer-filters";

describe("designer filters", () => {
  const work = { size: "120 × 80", width: 1200, height: 800 };
  it("keeps works inside the width and height range", () => {
    expect(matchesDimensions(work, { ...EMPTY_SIZE, minW: "100", maxW: "130", maxH: "90" })).toBe(true);
    expect(matchesDimensions(work, { ...EMPTY_SIZE, maxW: "100" })).toBe(false);
    expect(matchesDimensions({ ...work, size: "" }, { ...EMPTY_SIZE, minW: "10" })).toBe(false);
  });
  it("matches any of the chosen colours and passes everything when none is chosen", () => {
    expect(matchesColors("unknown-work", [])).toBe(true);
    expect(matchesColors("unknown-work", ["red"])).toBe(false);
  });
});
