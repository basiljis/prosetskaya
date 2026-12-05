import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { useSitePrefs } from "@/hooks/use-site-prefs";
import { NotificationBell } from "@/components/notification-bell";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, type ReactNode } from "react";

export function SimplePage({ title, kicker, children, wide }: { title: string; kicker?: string; children: ReactNode; wide?: boolean }) {
  const prefs = useSitePrefs();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteHeader {...prefs} />
      <article className={`mx-auto px-5 pb-12 pt-7 md:px-10 ${wide ? "max-w-[1520px]" : "max-w-[760px]"}`}>
        {kicker && <p className="mb-3 text-[10px] uppercase text-muted-foreground">{kicker}</p>}
        <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
        {children}
      </article>
      <SiteFooter lang={prefs.lang} />
    </main>
  );
}
