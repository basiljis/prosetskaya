/** Latest stated year first; unknown years come last. Preserve the original order for equal years. */
export function newestFirst<T extends { year: string }>(works: readonly T[]): T[] {
  const year = (w: T) => Math.max(0, ...(w.year.match(/\b(?:19|20)\d{2}\b/g) ?? []).map(Number));
  return [...works].sort((a, b) => year(b) - year(a));
}
