import { AccountOrderDelivery } from "@/components/account-order-delivery";
import { canAddOrderDelivery, readOrderDelivery } from "@/lib/order-delivery";
import { AccountOrderActions } from "@/components/account-order-actions";
import { AccountProfile } from "@/components/account-profile";
import { AccountEmpty, AccountSummary } from "@/components/account-ui";
import { useIdentity } from "@/hooks/use-identity";
import { Box, CreditCard, Heart, Mail, Package, Sofa, UserRound } from "lucide-react";
import { AccountInteriors } from "@/components/account-interiors";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/lib/backend/client";
import { SimplePage } from "@/components/simple-page";
import { useArtworks } from "@/hooks/use-artworks";
import { exhibitionFavorites } from "@/lib/exhibition-favorites";
import { isProjectWork } from "@/lib/directions";
import { useFavorites } from "@/hooks/use-favorites";
import { FavoriteButton } from "@/components/favorite-button";
import { ArtworkViewer } from "@/components/artwork-viewer";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { methodLabel, rub, statusLabel } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/account")({
  validateSearch: (s: Record<string, unknown>): { tab?: string } => ({ tab: typeof s["tab"] === "string" ? s["tab"] : "orders" }),
  head: () => ({ meta: [
    { title: "Личный кабинет — Юлия Просецкая" },
    { name: "description", content: "Заказы, статусы покупки, избранные картины и подписка в галерее Юлии Просецкой." },
    { property: "og:title", content: "Личный кабинет галереи Юлии Просецкой" },
    { property: "og:description", content: "Заказы, избранное и подписка на обновления художницы." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }), component: Account,
});

function Account() {
  const search = Route.useSearch();
  const tabNavigate = Route.useNavigate();
  const artworks = useArtworks();
  const fav = useFavorites();
  const liked = artworks.filter((w) => fav.ids.has(w.id));
  const hallFavorites = exhibitionFavorites(artworks.filter((w) => !isProjectWork(w)), fav.ids);
  const [viewer, setViewer] = useState<number | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ["account"], refetchInterval: 15_000, queryFn: async () => {
    const { data: u, error } = await supabase.auth.getUser();
    if (error || !u.user) throw new Error("Не удалось проверить вход.");
    const user = u.user;
    const [orders, admin, sub] = await Promise.all([
      supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }),
      supabase.from("subscribers").select("subscribed").eq("email", (user.email ?? "").toLowerCase()).maybeSingle(),
    ]);
    if (orders.error || admin.error || sub.error) throw new Error("Не удалось загрузить кабинет.");
    return { email: user.email, orders: (orders.data ?? []).map((order) => ({ ...order, ...readOrderDelivery(order) })), admin: !!admin.data, subscribed: !!sub.data?.subscribed };
  } });
  const data = q.data;
  const me = useIdentity();
  const setTab = (tab: string) => void tabNavigate({ search: { tab } });
  const tab = "md:justify-start md:rounded-lg md:w-full group h-10 shrink-0 gap-2 rounded-full border border-transparent px-4 text-xs text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none sm:text-sm [&_svg]:size-4";
  const signOut = async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); void navigate({ to: "/auth", replace: true }); };
  return <SimplePage title="Личный кабинет" kicker="Личный кабинет" wide>

    {q.isError && <p role="alert" className="mt-5 text-sm text-destructive">Не удалось загрузить кабинет. <Button variant="editorial" onClick={() => q.refetch()}>Повторить</Button></p>}
    <AccountSummary name={me?.name ?? ""} email={data?.email ?? me?.email ?? ""} avatar={me?.avatar ?? ""} admin={!!data?.admin} onTab={setTab} onSignOut={() => void signOut()} stats={[{ label: "Заказы", value: String(data?.orders.length ?? 0), tab: "orders" }, { label: "Избранное", value: String(liked.length), tab: "favorites" }, { label: "Рассылка", value: data?.subscribed ? "Да" : "Нет", tab: "subscription" }]} />
    <Tabs value={search.tab ?? "orders"} onValueChange={setTab} className="mt-6 min-h-[420px] items-start gap-x-8 md:grid md:grid-cols-[210px_minmax(0,1fr)]">
      <TabsList className="-mx-5 flex h-auto w-auto justify-start gap-1.5 overflow-x-auto rounded-none bg-transparent px-5 py-1 [scrollbar-width:none] md:sticky md:top-[92px] md:col-start-1 md:row-start-1 md:mx-0 md:flex-col md:items-stretch md:border-r md:border-border md:pr-4 md:pl-0">
        <TabsTrigger value="orders" className={tab}><Package />Заказы</TabsTrigger>
        <TabsTrigger value="favorites" className={tab}><Heart />Избранное</TabsTrigger>
        <TabsTrigger value="interiors" className={tab}><Sofa />Мой интерьер</TabsTrigger>
        <TabsTrigger value="profile" className={tab}><UserRound />Персональные данные</TabsTrigger>
        <TabsTrigger value="payment" className={tab}><CreditCard />Оплата и возврат</TabsTrigger>
        <TabsTrigger value="subscription" className={tab}><Mail />Подписка</TabsTrigger>
      </TabsList>
      <TabsContent value="orders" className="mt-8 min-h-[420px] w-full min-w-0 md:col-start-2 md:row-start-1 md:mt-0">
        {q.isLoading && <p role="status" className="text-sm">Загрузка заказов…</p>}
        <h2 className="font-display text-3xl">Заказы</h2>
        {data?.orders.length === 0 && <div className="mt-5"><AccountEmpty icon={<Package />} title="Заказов пока нет" text="Здесь появятся ваши заявки на покупку и их статусы. Статус обновляется автоматически, когда Юлия обработает заявку." action={<Button asChild variant="outline" className="rounded-full"><Link to="/" hash="works">Перейти в галерею</Link></Button>} /></div>}
        {!!data?.orders.length && <div className="mt-5 hidden grid-cols-[96px_minmax(0,1fr)_auto] gap-5 border-b border-border pb-3 text-xs text-muted-foreground md:grid"><span>Картина</span><span>Название · способ · дата · сумма</span><span>Статус</span></div>}
        <ul>{data?.orders.map((o) => { const w = artworks.find((a) => a.id === o.artwork_id); return <li key={o.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-5 border-b border-border py-5 md:grid-cols-[96px_minmax(0,1fr)_auto]">
          {w ? <img src={w.image} alt={o.artwork_title} className="aspect-square w-full object-contain" /> : <span />}
          <div><p className="font-display text-2xl">{o.artwork_title}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{methodLabel[o.method]} · {new Date(o.created_at).toLocaleDateString("ru-RU")} · {rub(o.amount)}</p></div>
          <div className="col-start-2 md:col-start-auto md:max-w-60 md:text-right"><p className="inline-block rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary">{statusLabel[o.status] ?? o.status}</p><p className="mt-2 text-xs text-muted-foreground">Обновлён {new Date(o.updated_at).toLocaleString("ru-RU")}</p><AccountOrderActions order={o} /><AccountOrderDelivery order={o} /></div>
        </li>; })}</ul>
      </TabsContent>
      <TabsContent value="favorites" className="mt-8 min-h-[420px] w-full min-w-0 md:col-start-2 md:row-start-1 md:mt-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-3xl">Избранное</h2>{hallFavorites.length > 0 && <Button asChild variant="outline" className="rounded-full"><Link to="/exhibition" onClick={() => { sessionStorage.setItem("prosetskaya-exhibition", JSON.stringify(hallFavorites.map((w) => w.id))); sessionStorage.setItem("prosetskaya-exhibition-name", JSON.stringify(["Избранное", "Favourites"])); }}><Box />Смотреть в виртуальной галерее</Link></Button>}</div>
        {liked.length === 0 ? <AccountEmpty icon={<Heart />} title="В избранном пока пусто" text="Нажмите на сердечко рядом с названием картины — она сохранится здесь, и её можно будет примерить в своём интерьере." action={<Button asChild variant="outline" className="rounded-full"><Link to="/" hash="works">Выбрать картины</Link></Button>} /> : <ul className="grid grid-cols-2 gap-5 md:grid-cols-4 xl:grid-cols-5">{liked.map((w, i) => <li key={w.id}>
          <Button variant="artwork" onClick={() => setViewer(i)} className="h-auto w-full p-0" title={`Открыть ${w.ru}`}><img src={w.image} alt={w.ru} loading="lazy" className="aspect-[4/5] w-full object-contain" /></Button>
          <div className="mt-2 flex items-start justify-between gap-2"><p className="text-sm">{w.ru}</p><FavoriteButton id={w.id} lang="ru" /></div><p className="text-xs text-muted-foreground">{[w.year, w.size].filter(Boolean).join(" · ")}</p>
        </li>)}</ul>}
      </TabsContent>
      <TabsContent value="subscription" className="mt-8 min-h-[420px] w-full min-w-0 md:col-start-2 md:row-start-1 md:mt-0"><h2 className="font-display text-3xl">Подписка</h2>
        <label className="mt-5 flex max-w-2xl cursor-pointer items-start gap-3 rounded-lg border border-border p-5 text-sm leading-6"><Checkbox className="mt-0.5" checked={!!data?.subscribed} disabled={!data} onCheckedChange={async (v) => { const { error } = await supabase.rpc("set_my_subscription", { _on: v === true }); if (error) alert("Не удалось изменить подписку"); else void qc.invalidateQueries({ queryKey: ["account"] }); }} /><span>Я даю отдельное согласие на рекламную рассылку о новых работах, выставках и предложениях художницы. Отозвать его можно, сняв эту отметку. <Link to="/marketing-consent" target="_blank" className="underline">Полный текст согласия</Link></span></label>
      </TabsContent>
      <TabsContent value="payment" className="mt-8 min-h-[420px] w-full min-w-0 md:col-start-2 md:row-start-1 md:mt-0"><h2 className="font-display text-3xl">Оплата и возврат</h2><div className="mt-5 max-w-2xl rounded-lg border border-border p-5"><p className="text-sm leading-7 text-muted-foreground">Условия покупки согласуются в договоре. Для отмены или возврата направьте обращение с номером заказа.</p><div className="mt-5 flex flex-wrap gap-3"><Button asChild variant="outline" className="rounded-full"><Link to="/payment-terms">Условия покупки, оплаты и возврата</Link></Button><Button asChild variant="ghost" className="rounded-full"><Link to="/contacts">Написать Юлии</Link></Button></div></div></TabsContent>
      <TabsContent value="profile" className="mt-8 min-h-[420px] w-full min-w-0 md:col-start-2 md:row-start-1 md:mt-0"><AccountProfile deliveryAllowed={!!data?.orders.some((order) => canAddOrderDelivery(order.status))} /></TabsContent>
      <TabsContent value="interiors" className="mt-8 min-h-[420px] w-full min-w-0 md:col-start-2 md:row-start-1 md:mt-0"><AccountInteriors liked={liked} /></TabsContent>
    </Tabs>
    {viewer !== null && <ArtworkViewer works={liked} index={viewer} lang="ru" purchaseActions onChange={setViewer} onClose={() => setViewer(null)} />}
  </SimplePage>;
}
