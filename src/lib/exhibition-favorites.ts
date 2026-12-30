/** Keep favourites within the public gallery catalogue; unavailable IDs never enter a hall. */
export function exhibitionFavorites<T extends { id: string }>(works: readonly T[], favoriteIds: ReadonlySet<string>): T[] {
  return works.filter((work) => favoriteIds.has(work.id));
}
