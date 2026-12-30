import { expect, it } from "vitest";
import { exhibitionFavorites } from "./exhibition-favorites";
import { exhibitionPage, exhibitionPageCount } from "./exhibition-pages";

it("shows only favourited works present in the gallery catalogue", () => {
  expect(exhibitionFavorites([{ id: "a" }, { id: "b" }, { id: "c" }], new Set(["c", "a", "unavailable"])))
    .toEqual([{ id: "a" }, { id: "c" }]);
});
it("does not replace empty favourites with all artworks", () => {
  expect(exhibitionFavorites([{ id: "a" }], new Set())).toEqual([]);
});
it("makes every favourited painting accessible across halls", () => {
  const works = Array.from({ length: 29 }, (_, n) => ({ id: String(n) }));
  const liked = exhibitionFavorites(works, new Set(works.map((w) => w.id)));
  expect(Array.from({ length: exhibitionPageCount(liked.length) }, (_, p) => exhibitionPage(liked, p)).flat()).toEqual(works);
});
