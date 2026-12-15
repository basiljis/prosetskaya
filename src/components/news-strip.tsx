import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowUpRight, Newspaper, X } from "lucide-react";
import { supabase } from "@/lib/backend/client";
import { newsKind, type NewsItem } from "@/lib/news";

/** News live behind a single entry point; list and detail share one accessible modal. */
export function NewsStrip({ lang }: { lang: "ru" | "en" }) {
  const { data } = useQuery({ queryKey: ["news"], queryFn: async () => {
    const { data } = await supabase.from("news").select("*").eq("published", true).order("created_at", { ascending: false }).limit(30);
    return (data ?? []) as NewsItem[];
  }, staleTime: 60_000 });
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState<NewsItem | null>(null);
  const ru = lang === "ru";
  const title = (n: NewsItem) => (lang === "en" && n.title_en) || n.title_ru;
  if (!data?.length) return null;
  return <div className="mb-5 flex justify-end">
    <Button variant="outline" className="rounded-full" onClick={() => { setSelected(null); setVisible(true); }}><Newspaper />{ru ? "Новости" : "News"}<span className="text-xs text-muted-foreground">{data.length}</span><ArrowUpRight /></Button>
    <Dialog.Root open={visible} onOpenChange={setVisible}>
      <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[95] bg-foreground/60" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[96] max-h-[90dvh] w-[min(94vw,1000px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-background p-6 text-foreground md:p-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            {selected ? <Button variant="editorial" className="px-0" onClick={() => setSelected(null)}><ArrowLeft />{ru ? "Все новости" : "All news"}</Button> : <Newspaper className="text-primary" />}
            <Dialog.Close asChild><Button variant="editorial" size="icon" aria-label={ru ? "Закрыть" : "Close"}><X /></Button></Dialog.Close>
          </div>
          <Dialog.Title className="font-display text-3xl leading-tight md:text-4xl">{selected ? title(selected) : ru ? "Новости" : "News"}</Dialog.Title>
          {selected ? <>
            <p className="mt-3 text-xs text-primary">{newsKind[selected.kind][lang]}{selected.event_date ? ` · ${selected.event_date}` : ""}</p>
            {selected.image_url && <img src={selected.image_url} alt={title(selected)} className="mt-5 max-h-[50dvh] w-full object-contain" />}
            <Dialog.Description className="mt-5 whitespace-pre-line text-sm leading-7">{(lang === "en" && selected.body_en) || selected.body_ru}</Dialog.Description>
            {selected.link_url === "/instructions" && <Button asChild variant="editorial" className="mt-5 px-0"><Link to="/instructions" onClick={() => setVisible(false)}>{ru ? "Посмотреть в своём интерьере" : "Preview in your own room"}<ArrowUpRight /></Link></Button>}
          </> : <>
            <Dialog.Description className="sr-only">{ru ? "Новости, новые работы и выставки Юлии Просецкой" : "News, artworks and exhibitions by Yulia Prosetskaya"}</Dialog.Description>
            <ul className="mt-6 divide-y divide-border">{data.map((n) => <li key={n.id}>
              <Button variant="editorial" onClick={() => setSelected(n)} className="h-auto w-full items-start justify-start gap-4 whitespace-normal rounded-none px-0 py-5 text-left">
                {n.image_url && <img src={n.image_url} alt="" className="size-20 shrink-0 rounded-sm object-cover" />}
                <span className="min-w-0 flex-1"><span className="block text-xs text-muted-foreground">{newsKind[n.kind][lang]}{n.event_date ? ` · ${n.event_date}` : ""}</span><span className="mt-2 block font-display text-2xl leading-tight">{title(n)}</span></span><ArrowUpRight className="mt-1 shrink-0" />
              </Button>
            </li>)}</ul>
          </>}
        </Dialog.Content></Dialog.Portal>
    </Dialog.Root>
  </div>;
}
