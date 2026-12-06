import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { useSitePrefs } from "@/hooks/use-site-prefs";
import type { Lang } from "@/lib/artworks";
export function ProjectPageShell({ children }: { children: (lang: Lang) => ReactNode }) {
  const prefs = useSitePrefs();
  return <main className="min-h-screen bg-background text-foreground"><SiteHeader {...prefs} />{children(prefs.lang)}<SiteFooter lang={prefs.lang} /></main>;
}
