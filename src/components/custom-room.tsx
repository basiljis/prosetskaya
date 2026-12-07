import { db, type SavedInterior } from "@/lib/extra-db";
import { uploadUserImage } from "@/lib/uploads";
import { useIdentity } from "@/hooks/use-identity";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ImagePlus, Move, RotateCcw, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { artworkSizeCm } from "@/lib/boutique";
import { calibrationScale } from "@/lib/designer-filters";
import type { Artwork, Lang } from "@/lib/artworks";

type Point = { x: number; y: number };
export function CustomRoom({ work, lang, saved }: { work: Artwork; lang: Lang; saved?: SavedInterior & { url: string } }) {
  const ru = lang === "ru";
  const user = useIdentity(); const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false); const [busy, setBusy] = useState(false); const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [ratio, setRatio] = useState(1.5);
  const [cm, setCm] = useState("300");
  const [reference, setReference] = useState("wall");
  const [points, setPoints] = useState<Point[]>([]);
  const [marking, setMarking] = useState(true);
  const [position, setPosition] = useState<Point>({ x: 0.5, y: 0.4 });
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1);
  const dimensions = artworkSizeCm(work);
  useEffect(() => {
    if (!saved) return;
    setPhoto(saved.url); setCm(String(saved.reference_cm)); setPoints([{ x: saved.ax, y: saved.ay }, { x: saved.bx, y: saved.by }]); setMarking(false);
  }, [saved]);
  const choose = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 20 * 1024 * 1024) { setError(ru ? "Выберите изображение до 20 МБ." : "Choose an image under 20 MB."); return; }
    setError(""); setNote(""); setFile(f); setPhoto(URL.createObjectURL(f)); setPoints([]); setMarking(true);
  };
  const save = async () => {
    const a = points[0], b = points[1]; if (!file || !user || !a || !b || Number(cm) <= 0) return;
    setBusy(true); setError("");
    try {
      const uploaded = await uploadUserImage(file, "interior");
      const { error } = await db.from("saved_interiors").insert({ user_id: user.id, title: file.name.replace(/\.[^.]+$/, ""), photo_path: uploaded.path, reference_cm: Number(cm), ax: a.x, ay: a.y, bx: b.x, by: b.y });
      if (error) throw new Error(ru ? "Не удалось сохранить интерьер: администратору нужно выполнить 05_profiles_interiors.sql и настроить хранилище artworks. Фото можно примерить без сохранения." : "Could not save the room.");
      setNote(ru ? "Интерьер сохранён в личном кабинете" : "Room saved to your account"); setFile(null); void qc.invalidateQueries({ queryKey: ["saved-interiors"] });
    } catch (x) { setError(x instanceof Error ? x.message : "Не удалось сохранить."); } finally { setBusy(false); }
  };
  useEffect(() => { if (!photo) return; return () => URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth)); observer.observe(el);
    return () => observer.disconnect();
  }, [photo]);
  const a = points[0], b = points[1];
  const scale = a && b ? calibrationScale(a, b, Number(cm), width) : null;
  const point = (e: PointerEvent<HTMLElement>): Point => {
    const box = stage.current?.getBoundingClientRect();
    return box ? { x: Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)), y: Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)) } : position;
  };
  return <div role="region" aria-label={ru ? "Загрузка интерьера" : "Room upload"} onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragging(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setDragging(false); choose(e.dataTransfer.files[0]); }} className={`flex w-full max-w-5xl flex-col gap-3 ${dragging ? "outline-2 outline-dashed outline-primary" : ""}`}>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap">
      <Button variant="outline" size="sm" onClick={() => input.current?.click()}><ImagePlus />{ru ? "Загрузить фото" : "Upload photo"}</Button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
      <span className="min-w-0 text-xs opacity-60">{ru ? "Фото остаётся на вашем устройстве" : "Photo stays on your device"}</span>
    </div>
    {photo && <>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs">{ru ? "Масштаб по" : "Reference"}<select value={reference} onChange={(e) => { setReference(e.target.value); setPoints([]); setMarking(true); }} className="mt-1 block h-9 border border-current/25 bg-background px-2 text-foreground"><option value="wall">{ru ? "Ширине стены" : "Wall width"}</option><option value="object">{ru ? "Размеру объекта" : "Object dimension"}</option></select></label>
        <label className="w-24 text-xs">{ru ? "Размер, см" : "Size, cm"}<Input type="number" min="1" max="10000" value={cm} onChange={(e) => setCm(e.target.value)} className="mt-1 h-9 bg-background text-foreground" /></label>
        <Button variant="outline" size="sm" onClick={() => { setPoints([]); setMarking(true); }}><Ruler />{ru ? "Отметить края" : "Mark endpoints"}</Button>
        <Button variant={marking ? "outline" : "default"} disabled={!scale} size="sm" onClick={() => setMarking(false)}><Move />{ru ? "Разместить картину" : "Place painting"}</Button>
        <Button variant="artwork" size="icon" title={ru ? "В центр" : "Center painting"} onClick={() => setPosition({ x: 0.5, y: 0.4 })}><RotateCcw /></Button>
      </div>
      <p className="text-xs opacity-70">{marking ? (ru ? "Отметьте два края стены или объекта с известным размером." : "Mark both ends of the wall or object with a known dimension.") : (ru ? "Перетащите картину на стену. Масштаб приблизительный при перспективе фотографии." : "Drag the painting onto the wall. Perspective can affect scale.")}</p>
      <div ref={stage} className="relative mx-auto w-full max-w-full overflow-hidden touch-none" style={{ aspectRatio: ratio, maxHeight: "52dvh", maxWidth: `calc(52dvh * ${ratio})` }} onPointerDown={(e) => {
        if (marking) { const next = points.length < 2 ? [...points, point(e)] : [point(e)]; setPoints(next); if (next.length === 2) setMarking(false); }
        else { e.currentTarget.setPointerCapture(e.pointerId); setPosition(point(e)); }
      }} onPointerMove={(e) => { if (!marking && e.currentTarget.hasPointerCapture(e.pointerId)) setPosition(point(e)); }} onPointerUp={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}>
        <img src={photo} alt={ru ? "Ваш интерьер" : "Your interior"} onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
        {points.map((p, i) => <span key={i} className="absolute z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-primary-foreground" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} />)}
        {scale && <img src={work.image} alt={work[lang]} draggable={false} className="room-artwork absolute -translate-x-1/2 -translate-y-1/2 object-contain" style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%`, width: `${dimensions.w * scale}px`, height: `${dimensions.h * scale}px` }} />}
      </div>
      {!work.size.trim() && <p className="text-xs text-destructive">{ru ? "Размер работы не указан: используется условный размер 60 см." : "Artwork size unknown: using an estimated 60 cm size."}</p>}
    </>}
    {!photo && <div className="grid min-h-48 place-items-center border border-dashed border-current/30"><ImagePlus className="size-10 opacity-40" /></div>}
    {photo && user && file && <Button variant="outline" size="sm" disabled={busy || !scale} onClick={() => void save()}>{ru ? "Сохранить в Мой интерьер" : "Save to My interiors"}</Button>}
    {note && <p role="status" className="text-xs text-primary">{note}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
