import { expect, it } from "vitest";
import { newestFirst } from "./catalogue-sort";
it("shows new works first by year with unknown years last", () => {
  const rows = [{ id: "old", year: "2020" }, { id: "unknown", year: "" }, { id: "new", year: "2026" }, { id: "same", year: "2026" }];
  expect(newestFirst(rows).map((w) => w.id)).toEqual(["new", "same", "old", "unknown"]);
  expect(rows[0]?.id).toBe("old");
});
