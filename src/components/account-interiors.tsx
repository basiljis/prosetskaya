import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomRoom } from "@/components/custom-room";
import { db, type SavedInterior } from "@/lib/extra-db";
import { useIdentity } from "@/hooks/use-identity";
import { AccountEmpty, AccountUnavailable } from "@/components/account-ui";
import { Sofa } from "lucide-react";
import { supabase } from "@/lib/backend/client";
import type { Artwork } from "@/lib/artworks";

type Room = SavedInterior & { url: string };
export function AccountInteriors({ liked }: { liked: readonly Artwork[] }) {
  const user = useIdentity(); const qc = useQueryClient(); const [selected, setSelected] = useState<Room | null>(null); const [workId, setWorkId] = useState(""); const [adding, setAdding] = useState(false); const [error, setError] = useState("");
  const q = useQuery({ queryKey: ["saved-interiors", user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return []; const { data, error } = await db.from("saved_interiors").select("*").eq("user_id", user.id).order("created_at", { ascending: false }); if (error) throw error;
    return Promise.all((data as SavedInterior[]).map(async (r) => { const { data: image, error } = await supabase.storage.from("artworks").createSignedUrl(r.photo_path, 3600); if (error || !image) throw new Error("Фото недоступно"); return { ...r, url: image.signedUrl }; }));
  } });
  const work = liked.find((w) => w.id === workId) ?? liked[0];
  const remove = async (r: Room) => { if (!confirm(`Удалить интерьер «${r.title}»?`)) return; const { error } = await db.from("saved_interiors").delete().eq("id", r.id); if (error) { setError("Не удалось удалить."); return; } await supabase.storage.from("artworks").remove([r.photo_path]); setSelected(null); void qc.invalidateQueries({ queryKey: ["saved-interiors"] }); };
  return <section><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-3xl">Мой интерьер</h2><Button variant="outline" className="rounded-full" onClick={() => { setSelected(null); setAdding(true); }}><ImagePlus />Добавить интерьер</Button></div>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Загрузите фото своей комнаты, отметьте известный размер — и примеряйте избранные картины в реальном масштабе.</p>
    {q.isError && <div className="mt-5"><AccountUnavailable admin={!!user?.admin} /></div>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    <ul className="mt-6 grid gap-5 sm:grid-cols-3">{q.data?.map((r) => <li key={r.id}><Button variant="artwork" className="w-full" onClick={() => { setSelected(r); setAdding(false); }}><img src={r.url} alt={r.title} className="aspect-[3/2] w-full rounded-lg object-cover" /></Button><div className="mt-2 flex items-center justify-between gap-3"><p className="text-sm">{r.title}</p><Button variant="editorial" size="icon" title="Удалить интерьер" aria-label="Удалить интерьер" onClick={() => void remove(r)}><Trash2 /></Button></div></li>)}</ul>
    {(selected || adding) && <div className="mt-8 border-t border-border pt-6">
      {work ? <><div className="mb-5 flex gap-3 overflow-x-auto">{liked.map((w) => <Button key={w.id} variant={work.id === w.id ? "outline" : "artwork"} className="h-auto w-20 shrink-0 p-1" title={w.ru} onClick={() => setWorkId(w.id)}><img src={w.image} alt={w.ru} className="aspect-square w-full object-contain" /></Button>)}</div><CustomRoom key={selected?.id ?? "new"} work={work} lang="ru" {...(selected ? { saved: selected } : {})} /></> : <p className="text-sm text-muted-foreground">Добавьте картины в избранное, чтобы примерить их в своём интерьере.</p>}
    </div>}
    {!selected && !adding && (q.data?.length === 0 || q.isError) && <div className="mt-6"><AccountEmpty icon={<Sofa />} title="Сохранённых интерьеров пока нет" text="Примерить картину на своём фото можно уже сейчас — нажмите «Добавить интерьер». Сохранённые комнаты будут храниться здесь." /></div>}
  </section>;
}
