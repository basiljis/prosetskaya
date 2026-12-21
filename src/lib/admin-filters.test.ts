import { describe, expect, it } from "vitest";
import { isProjectRequest, matchesPrice, pendingPurchases } from "./admin-filters";
import { rotatedDimensions } from "./artwork-image";
describe("admin requests and artwork controls", () => {
  it("counts only unprocessed purchase requests", () => {
    expect(pendingPurchases([{ status: "new" }, { status: "new" }, { status: "completed" }, { status: "cancelled" }, { status: "processing" }])).toBe(2);
  });
  it("separates project enquiries from ordinary messages including old project submissions", () => {
    expect(isProjectRequest({ topic: "Спецпроект: Роспись стен" })).toBe(true);
    expect(isProjectRequest({ topic: "Роспись стен" })).toBe(true);
    expect(isProjectRequest({ topic: "Декорации / работа в кино" })).toBe(true);
    expect(isProjectRequest({ topic: "Вопрос о картине" })).toBe(false);
    expect(isProjectRequest({ topic: "" })).toBe(false);
  });
  it("filters by whether a price is present, including zero", () => {
    expect(matchesPrice(1000, "priced")).toBe(true);
    expect(matchesPrice(0, "priced")).toBe(true);
    expect(matchesPrice(null, "priced")).toBe(false);
    expect(matchesPrice(null, "unpriced")).toBe(true);
    expect(matchesPrice(1000, "unpriced")).toBe(false);
  });
  it("swaps photo dimensions on a clockwise quarter turn", () => {
    expect(rotatedDimensions(800, 1200, 1)).toEqual({ width: 1200, height: 800 });
    expect(rotatedDimensions(800, 1200, 2)).toEqual({ width: 800, height: 1200 });
  });
});

import { matchesArtworkScope } from "./admin-filters";
it("separates Gallery and Special Projects for both legacy and assigned works", () => {
  const gallery = { category: "painting", categories: ["painting"], project_id: null };
  const assigned = { ...gallery, project_id: "murals" };
  const legacy = { ...gallery, categories: ["painting", "projects"] };
  expect(matchesArtworkScope(gallery, "gallery")).toBe(true);
  expect(matchesArtworkScope(gallery, "projects")).toBe(false);
  expect(matchesArtworkScope(assigned, "gallery")).toBe(false);
  expect(matchesArtworkScope(assigned, "projects")).toBe(true);
  expect(matchesArtworkScope(legacy, "projects")).toBe(true);
});
