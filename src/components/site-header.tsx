import { SocialLinks } from "@/components/social-links";
import { scrollToGallerySection } from "@/lib/section-scroll";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Box, LogOut, Menu, Moon, Settings, Sun, User, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { ArtistMark } from "@/components/artist-mark";
import { NotificationBell } from "@/components/notification-bell";
import { useIdentity } from "@/hooks/use-identity";
import { supabase } from "@/lib/backend/client";
import { copy } from "@/lib/gallery-copy";
import type { Lang } from "@/lib/artworks";

export function SiteHeader({ lang, dark, setLang, setDark, backOnly = false }: { lang: Lang; dark: boolean; setLang: (l: Lang) => void; setDark: (d: boolean) => void; backOnly?: boolean }) {
  const [open, setOpen] = useState(false); const t = copy[lang]; const ru = lang === "ru";
  const identity = useIdentity(); const qc = useQueryClient(); const navigate = useNavigate();
  const loc = useRouterState({ select: (s) => s.location });
  const links = [{ hash: "works", label: t.works }, { hash: "projects", label: ru ? "Спецпроекты" : "Projects" }, { hash: "about", label: t.about }, { hash: "contact", label: t.contact }];
  const logout = async () => { await supabase.auth.signOut(); qc.clear(); void navigate({ to: "/" }); };
  return <><header className="sticky top-0 z-40 border-b border-border bg-background">
    <div className={`gallery-shell flex h-[76px] items-center justify-between gap-2 ${backOnly ? "mobile-back-header" : ""}`}>
      {backOnly ? <Button asChild variant="editorial" size="icon" title={ru ? "В галерею" : "Gallery"}><Link to="/" hash="about" aria-label={ru ? "Назад" : "Back"}><ArrowLeft /></Link></Button> : <Link to="/" hash="top" aria-label={t.name} className="flex min-w-0 items-center gap-3"><ArtistMark className="h-12 w-9 shrink-0" alt="" /><span className="hidden border-l border-border pl-3 text-[10px] leading-4 xl:block">{t.gallery}<br />{t.location}</span></Link>}
      <nav className={`hidden items-center gap-9 2xl:gap-12 ${backOnly ? "md:flex" : "xl:flex"}`} aria-label={t.menu}>{links.map((l) => <Button asChild variant="editorial" key={l.hash} className="h-auto p-0 text-[13px] font-menu font-normal uppercase"><Link to={l.hash === "contact" ? "/contacts" : "/"} hash={l.hash === "contact" ? "" : l.hash} onClick={() => { if (loc.pathname === "/" && l.hash !== "contact") scrollToGallerySection(l.hash); }} aria-current={(l.hash === "contact" ? loc.pathname === "/contacts" : loc.pathname === "/" && loc.hash === l.hash) ? "page" : undefined} className="site-nav-link">{l.label}</Link></Button>)}</nav>
      <div className={`flex shrink-0 items-center gap-1 ${backOnly ? "hidden md:flex" : ""}`}>
        <Button asChild variant="editorial" size="icon" title={ru ? "Виртуальная выставка" : "Virtual exhibition"}><Link to="/exhibition" aria-label={ru ? "Виртуальная выставка" : "Virtual exhibition"}><Box /></Link></Button>
        <NotificationBell />
        {identity?.admin && <Button asChild variant="editorial" size="icon" title={ru ? "Админ-панель" : "Administration"}><Link to="/admin" aria-label={ru ? "Админ-панель" : "Administration"}><Settings /></Link></Button>}
        <Button asChild variant="editorial" size="icon" title={ru ? "Личный кабинет — персональные данные" : "Account — personal details"}><Link to="/account" search={{ tab: "profile" }} aria-label={ru ? "Личный кабинет" : "Account"}>{identity?.avatar ? <img src={identity.avatar} alt="" className="size-7 rounded-full object-cover" /> : <User />}</Link></Button>
        {identity && <Button variant="editorial" size="icon" title={ru ? "Выйти" : "Sign out"} aria-label={ru ? "Выйти" : "Sign out"} onClick={() => void logout()}><LogOut /></Button>}
        <Button variant="editorial" className="h-9 px-2 text-xs uppercase" aria-label={t.language} title={t.language} onClick={() => setLang(ru ? "en" : "ru")}>{lang}</Button>
        <Button variant="editorial" size="icon" aria-label={t.theme} title={t.theme} onClick={() => setDark(!dark)}>{dark ? <Sun /> : <Moon />}</Button>
        <Button variant="editorial" size="icon" aria-label={t.menu} title={t.menu} onClick={() => setOpen(true)} className="xl:hidden"><Menu /></Button>
      </div>
    </div>
  </header>
  <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal><Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[80] flex flex-col bg-background text-foreground">
    <div className="gallery-shell flex h-[76px] shrink-0 items-center justify-between border-b border-border"><Dialog.Title className="text-xl">{t.name}</Dialog.Title><Button variant="editorial" size="icon" aria-label={t.close} onClick={() => setOpen(false)}><X /></Button></div>
    <nav className="gallery-shell flex min-h-0 flex-1 flex-col justify-center overflow-auto">{links.map((l) => <Button asChild variant="editorial" key={l.hash} className="h-auto justify-between border-b border-border px-0 py-4 font-menu text-4xl sm:text-6xl"><Link to={l.hash === "contact" ? "/contacts" : "/"} hash={l.hash === "contact" ? "" : l.hash} aria-current={(l.hash === "contact" ? loc.pathname === "/contacts" : loc.pathname === "/" && loc.hash === l.hash) ? "page" : undefined} className="site-nav-link site-nav-link-mobile" onClick={() => { setOpen(false); if (loc.pathname === "/" && l.hash !== "contact") window.setTimeout(() => scrollToGallerySection(l.hash), 100); }}>{l.label}<ArrowUpRight /></Link></Button>)}</nav>
    <div className="gallery-shell flex flex-wrap items-center justify-between gap-4 py-6"><SocialLinks lang={lang} /><Button asChild variant="editorial" className="px-0"><Link to="/account" onClick={() => setOpen(false)}><User />{ru ? "Личный кабинет" : "Account"}</Link></Button></div>
  </Dialog.Content></Dialog.Portal></Dialog.Root></>;
}
