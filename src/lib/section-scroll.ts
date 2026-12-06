/** Align the sticky section marker immediately below the fixed gallery header. */
export function scrollToGallerySection(hash: string, smooth = true) {
  const section = document.getElementById(hash.replace(/^#/, ""));
  if (!section) return false;
  const marker = section.querySelector<HTMLElement>("[data-section-marker]");
  const target = marker ?? section;
  const top = target.getBoundingClientRect().top + window.scrollY - 76;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
  return true;
}
