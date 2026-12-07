import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { scrollToGallerySection } from "@/lib/section-scroll";
export function AnchorScroll() {
  const location = useRouterState({ select: (s) => s.location });
  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) return;
    let timer = 0; let attempts = 0;
    const run = () => { if (!scrollToGallerySection(location.hash) && attempts++ < 20) timer = window.setTimeout(run, 100); };
    timer = window.setTimeout(run, 120);
    return () => clearTimeout(timer);
  }, [location.pathname, location.hash, location.state.__TSR_key]);
  return null;
}
