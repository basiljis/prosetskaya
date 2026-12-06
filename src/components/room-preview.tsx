import { CustomRoom } from "@/components/custom-room";
import { Button } from "@/components/ui/button";
import { useState, useRef, type PointerEvent } from "react";
import type { Artwork, Lang } from "@/lib/artworks";
import { artworkSizeCm, boutique, hangLiftCm, ROOMS } from "@/lib/boutique";
import living from "@/assets/room-living.jpg.asset.json";
import dining from "@/assets/room-dining.jpg.asset.json";
import livingPortrait from "@/assets/room-living-portrait.jpg.asset.json";
import diningPortrait from "@/assets/room-dining-portrait.jpg.asset.json";
import { useIsMobile } from "@/hooks/use-mobile";

const photos = { living: living.url, dining: dining.url } as const;
const portraitPhotos = { living: livingPortrait.url, dining: diningPortrait.url } as const;

/** Painting hung on a magazine-style interior photo, scaled to the room's real wall width. */
export function RoomPreview({ work, lang }: { work: Artwork; lang: Lang }) {
  const stage = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => { const box = stage.current?.getBoundingClientRect(); if (box) setPosition({ x: Math.max(0.05, Math.min(0.95, (e.clientX - box.left) / box.width)), y: Math.max(0.05, Math.min(0.95, (e.clientY - box.top) / box.height)) }); };
  const [custom, setCustom] = useState(false);
  const [roomIndex, setRoomIndex] = useState(0);
  const base = ROOMS[roomIndex] ?? ROOMS[0];
  const vertical = useIsMobile();
  const room = vertical ? { ...base, ...base.portrait } : base;
  const { w, h } = artworkSizeCm(work);
  const photoHeightCm = room.wallCm * (vertical ? 1600 / 1088 : 1088 / 1920);
  const bottom = room.bottomPct + (hangLiftCm(h) / photoHeightCm) * 100;
  return (
    <figure className="flex w-full min-w-0 max-w-6xl shrink-0 flex-col items-center gap-3">
      <figcaption className="flex w-full flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="opacity-60">{lang === "ru" ? "Картина" : "Artwork"} {w} × {h} {lang === "ru" ? "см" : "cm"} · {base.furniture[lang]} · {boutique[lang].roomHint}</span>
        <span className="flex max-w-full flex-wrap gap-2">
          {ROOMS.map((r, i) => (
            <Button variant="artwork" key={r.id} type="button" onClick={() => { setRoomIndex(i); setCustom(false); setPosition(null); }} aria-pressed={!custom && i === roomIndex} className={`border-b-2 pb-0.5 ${i === roomIndex ? "border-primary" : "border-transparent opacity-60"}`}>{r[lang]}</Button>
          ))}
          <Button variant={custom ? "default" : "outline"} size="sm" onClick={() => setCustom(true)}>{lang === "ru" ? "Мой интерьер" : "My interior"}</Button>
        </span>
      </figcaption>
      {custom ? <CustomRoom work={work} lang={lang} /> : <div ref={stage} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e); }} onPointerUp={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }} className={`relative w-full overflow-hidden touch-none ${vertical ? "aspect-[1088/1600] max-h-[70vh] max-w-[calc(70vh*0.68)]" : "aspect-[1920/1088] max-w-[calc((100dvh-11rem)*1920/1088)]"}`}>
        <img draggable={false} src={(vertical ? portraitPhotos : photos)[room.id]} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div
          className="room-artwork absolute left-1/2 -translate-x-1/2"
          style={{ width: `${(w / room.wallCm) * 100}%`, aspectRatio: `${w} / ${h}`, ...(position ? { left: `${position.x * 100}%`, top: `${position.y * 100}%`, transform: "translate(-50%, -50%)" } : { bottom: `${bottom}%` }) }}
        >
          <img draggable={false} src={work.image} alt={work[lang]} className="h-full w-full object-cover" />
        </div>
      </div>}
    </figure>
  );
}
