import { FavoriteButton } from "@/components/favorite-button";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, RotateCw, Settings, Eye, EyeOff, Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArtworkCaption } from "@/components/artwork-caption";
import { canPurchaseArtwork, type Artwork, type Lang } from "@/lib/artworks";
import { copy } from "@/lib/gallery-copy";
import { nextArtworkIndex } from "@/lib/gallery-navigation";
import { availability, boutique } from "@/lib/boutique";
import { RoomPreview } from "@/components/room-preview";
import { InquiryDialog } from "@/components/inquiry-dialog";
import { canPreviewInRoom, fallbackProjects, type Project } from "@/lib/projects";
import { CheckoutDialog } from "@/components/checkout-dialog";
import { useShop } from "@/hooks/use-shop";
import { rub } from "@/lib/shop";
import { Link } from "@tanstack/react-router";
import { useIdentity } from "@/hooks/use-identity";
import { downloadArtwork } from "@/lib/artwork-image";
import { toast } from "sonner";

const backgrounds = [
  { surface: "bg-viewer-light text-viewer-light-foreground", swatch: "bg-viewer-light", label: "lightBg" },
  { surface: "bg-viewer-dark text-viewer-dark-foreground", swatch: "bg-viewer-dark", label: "darkBg" },
  { surface: "bg-viewer-gray text-viewer-gray-foreground", swatch: "bg-viewer-gray", label: "grayBg" },
] as const;

export function ArtworkViewer({ works, index, lang, onChange, onClose, viewOnly = false, projects = fallbackProjects, purchaseActions = false, initialAction }: {
  works: readonly Artwork[]; index: number; lang: Lang; projects?: readonly Project[]; viewOnly?: boolean; purchaseActions?: boolean; initialAction?: "room" | "inquiry" | "checkout" | undefined; onChange: (index: number) => void; onClose: () => void;
}) {
  const admin = useIdentity()?.admin;
  const [turns, setTurns] = useState(0);
  useEffect(() => { setTurns(0); }, [index]);
  const [hidden, setHidden] = useState(false);
  const [auto, setAuto] = useState(false);
  const [background, setBackground] = useState(1);
  const [room, setRoom] = useState(initialAction === "room");
  const [inquiry, setInquiry] = useState(initialAction === "inquiry");
  const [checkout, setCheckout] = useState(initialAction === "checkout");
  const shop = useShop().data;
  const b = boutique[lang];
  const work = works[index];
  const t = copy[lang];
  const photo = viewOnly || (!!work && !canPreviewInRoom(work, projects));
  const go = useCallback((direction: number) => onChange(nextArtworkIndex(index, direction, works.length)), [index, works.length, onChange]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (inquiry || checkout) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); go(-1); }
      if (event.key === "ArrowRight") { event.preventDefault(); go(1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, inquiry, checkout]);

  useEffect(() => {
    if (!auto || inquiry || checkout || works.length < 2) return;
    const timer = window.setInterval(() => go(1), 5000);
    return () => window.clearInterval(timer);
  }, [auto, inquiry, checkout, go, works.length]);

  if (!work) return null;
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Content aria-describedby="artwork-details" className={`viewer-surface fixed inset-0 z-[90] flex h-dvh flex-col transition-colors duration-300 ${backgrounds[background]?.surface ?? backgrounds[0].surface}`}>
          <Dialog.Title className="sr-only">{work[lang]}</Dialog.Title>
          <Dialog.Description className="sr-only">{work[lang]} — {lang === "ru" ? work.mediumRu : work.mediumEn}</Dialog.Description>
          <div hidden={hidden} className={`${hidden ? "hidden" : "flex"} h-20 shrink-0 items-center justify-between gap-3 px-5 md:px-10`}>
            <div className="flex items-center gap-3">
              <span className="hidden text-[10px] uppercase opacity-60 sm:inline">{t.background}</span>
              {backgrounds.map((bg, i) => <Button key={bg.label} variant="artwork" size="icon" onClick={() => setBackground(i)} aria-label={t[bg.label]} aria-pressed={background === i} title={t[bg.label]} className={`size-7 rounded-full border border-current ${bg.swatch} ${background === i ? "outline outline-1 outline-offset-4" : ""}`} />)}
            </div>

            <span className="hidden text-[11px] tabular-nums sm:inline opacity-60">{String(index + 1).padStart(2, "0")} / {String(works.length).padStart(2, "0")}</span>
            <div className="flex items-center gap-1">
            <Button variant="artwork" size="icon" title={lang === "ru" ? "Повернуть по часовой стрелке" : "Rotate clockwise"} aria-label={lang === "ru" ? "Повернуть по часовой стрелке" : "Rotate clockwise"} disabled={room} onClick={() => setTurns((n) => (n + 1) % 4)}><RotateCw /></Button>
            <Button variant="artwork" size="icon" title={lang === "ru" ? "Скачать картину" : "Download artwork"} aria-label={lang === "ru" ? "Скачать картину" : "Download artwork"} onClick={() => void downloadArtwork(work.image, work[lang]).catch(() => toast.error("Не удалось скачать изображение."))}><Download /></Button>
            <Button variant="artwork" size="icon" aria-label={lang === "ru" ? (auto ? "Остановить показ" : "Автоматический показ") : (auto ? "Pause slideshow" : "Slideshow")} title={lang === "ru" ? (auto ? "Остановить показ" : "Автоматический показ") : (auto ? "Pause slideshow" : "Slideshow")} onClick={() => setAuto(!auto)}>{auto ? <Pause /> : <Play />}</Button>
            <Button variant="artwork" size="icon" title={lang === "ru" ? "Скрыть все кнопки" : "Hide controls"} aria-label={lang === "ru" ? "Скрыть все кнопки" : "Hide controls"} onClick={() => setHidden(true)}><EyeOff /></Button>
            <Button variant="artwork" size="icon" onClick={onClose} aria-label={t.close} title={t.close}><X className="size-6" /></Button></div>
          </div>
          <div className={`relative flex min-h-0 flex-1 ${room && !photo ? "items-start" : "items-center"} justify-center ${hidden ? "p-2" : room ? "overflow-y-auto px-3 py-3 md:px-16" : "px-12 py-3 md:px-24"}`}>
            {!hidden && <Button variant="artwork" size="icon" className="absolute left-1 top-1/2 z-10 size-10 -translate-y-1/2 md:left-8" onClick={() => go(-1)} aria-label={t.previous} title={t.previous}><ArrowLeft className="size-6" /></Button>}
            {room && !photo ? <RoomPreview work={work} lang={lang} /> : <img src={work.image} alt={work[lang]} className={`viewer-image ${turns % 2 ? "max-h-[min(55dvh,70vw)] max-w-[min(55dvh,70vw)]" : ""}`} style={{ transform: `rotate(${turns * 90}deg)` }} />}
            {!hidden && <Button variant="artwork" size="icon" className="absolute right-1 top-1/2 z-10 size-10 -translate-y-1/2 md:right-8" onClick={() => go(1)} aria-label={t.next} title={t.next}><ArrowRight className="size-6" /></Button>}
          </div>
          {!hidden && <div id="artwork-details" className="grid shrink-0 gap-3 border-t border-current/15 px-5 py-3 md:grid-cols-[1fr_auto] md:items-center md:gap-16 md:px-10">
            <ArtworkCaption work={work} lang={lang} className="max-w-xl" titleAction={<span className="flex shrink-0 items-center"><FavoriteButton id={work.id} lang={lang} className="size-7 shrink-0 bg-transparent" />{admin && <Button asChild variant="artwork" size="icon" className="size-7" title={lang === "ru" ? "Редактировать картину" : "Edit artwork"}><Link to="/admin" search={{ tab: "works", artwork: work.id }} aria-label={lang === "ru" ? "Редактировать картину" : "Edit artwork"}><Settings className="size-4" /></Link></Button>}</span>} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {!photo && <Button variant="artwork" onClick={() => setRoom(!room)} aria-pressed={room} className={`rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] shadow-lg transition ${room ? "!bg-primary !text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-current" : "!bg-primary !text-primary-foreground hover:brightness-110"}`}>{room && <span className="mr-1.5 inline-block size-1.5 rounded-full bg-primary-foreground" />}{b.room}</Button>}
              <span className="text-[10px] opacity-60">{canPurchaseArtwork(work) ? (availability(work) === "print" ? b.print : b.original) : work.catalogueOnly ? (lang === "ru" ? "Авторский проект" : "Artist project") : work.sourceAvailability === "museum" ? (lang === "ru" ? "В музейной коллекции" : "In a museum collection") : work.sourceAvailability === "private" ? (lang === "ru" ? "В частной коллекции" : "In a private collection") : (lang === "ru" ? "Продана" : "Sold")}</span>
              {purchaseActions && shop?.showPrices && shop.prices[work.id] ? <span className="text-sm">{rub(shop.prices[work.id])}</span> : null}
              <Button variant="artwork" onClick={() => setInquiry(true)} className="border border-current px-4 py-2 text-xs">{purchaseActions ? (lang === "ru" ? "Вопрос" : "Ask") : canPurchaseArtwork(work) ? b.inquire : lang === "ru" ? "Написать Юлии" : "Write to Yulia"}<ArrowUpRight /></Button>
              {purchaseActions && canPurchaseArtwork(work) && !shop?.reserved.has(work.id) && <Button variant="default" onClick={() => setCheckout(true)} className="px-4 text-xs">{lang === "ru" ? "Купить" : "Buy"}<ArrowUpRight /></Button>}
            </div>
          </div>}
          {hidden && <Button variant="artwork" size="icon" className="absolute right-3 top-3 opacity-30 hover:opacity-100" title={lang === "ru" ? "Показать кнопки" : "Show controls"} aria-label={lang === "ru" ? "Показать кнопки" : "Show controls"} onClick={() => setHidden(false)}><Eye /></Button>}
          {inquiry && <InquiryDialog work={work} lang={lang} onClose={() => setInquiry(false)} />}
          {checkout && <CheckoutDialog work={work} price={shop?.prices[work.id] ?? null} online={!!shop?.online} onClose={() => setCheckout(false)} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}