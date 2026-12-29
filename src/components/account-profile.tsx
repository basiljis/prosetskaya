import { AccountPrivacy } from "@/components/account-privacy";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Camera, Loader2, Save } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db, EMPTY_PROFILE, type Profile } from "@/lib/extra-db";
import { uploadUserImage } from "@/lib/uploads";
import { useIdentity } from "@/hooks/use-identity";
import { AccountCard, AccountUnavailable } from "@/components/account-ui";

const schema = z.object({ full_name: z.string().trim().max(100), phone: z.string().trim().max(30), city: z.string().trim().max(100), postal_code: z.string().trim().max(20), address: z.string().trim().max(500) });
export function AccountProfile({ deliveryAllowed = false }: { deliveryAllowed?: boolean }) {
  const user = useIdentity(); const qc = useQueryClient(); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [note, setNote] = useState("");
  const q = useQuery({ queryKey: ["profile", user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return null; const { data, error } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle(); if (error) throw error; return data as Profile | null;
  } });
  const p = q.data ?? EMPTY_PROFILE;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!user) return; setError(""); setNote("");
    const f = new FormData(e.currentTarget); const v = schema.safeParse(Object.fromEntries(["full_name", "phone", "city", "postal_code", "address"].map((k) => [k, f.get(k) ?? (k === "city" ? p.city : k === "postal_code" ? p.postal_code : k === "address" ? p.address : "")])));
    if (!v.success) { setError("Проверьте поля."); return; } setBusy(true);
    try { const { error } = await db.from("profiles").upsert({ id: user.id, ...v.data, avatar_url: p.avatar_url }); if (error) throw error; setNote("Данные сохранены"); await Promise.all([qc.invalidateQueries({ queryKey: ["profile"] }), qc.invalidateQueries({ queryKey: ["identity"] }), qc.invalidateQueries({ queryKey: ["purchase-profile"] })]); }
    catch { setError("Не удалось сохранить данные: раздел ещё не подключён к базе."); } finally { setBusy(false); }
  };
  const avatar = async (file?: File) => {
    if (!file || !user) return; setBusy(true); setError("");
    try { const { url } = await uploadUserImage(file, "avatar"); const { error } = await db.from("profiles").upsert({ id: user.id, ...p, avatar_url: url }); if (error) throw error; await Promise.all([qc.invalidateQueries({ queryKey: ["profile"] }), qc.invalidateQueries({ queryKey: ["identity"] })]); setNote("Фото сохранено"); }
    catch (x) { setError(x instanceof Error && /Хранилище|изображение/.test(x.message) ? x.message : "Фото загружено, но не сохранено в профиле: раздел ещё не подключён к базе."); } finally { setBusy(false); }
  };
  return <section className="max-w-3xl"><h2 className="font-display text-3xl">Персональные данные</h2>
    {q.isError && <div className="mt-5"><AccountUnavailable admin={!!user?.admin} /></div>}
    <AccountCard title="Фото профиля" hint="Показывается в шапке сайта. JPG, PNG или WebP — фото уменьшится автоматически." className="mt-6">
      <div className="flex items-center gap-5"><div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-muted">{p.avatar_url ? <img src={p.avatar_url} alt="Ваше фото" className="size-20 object-cover" /> : <Camera className="text-muted-foreground" />}</div><Button asChild variant="outline" className="cursor-pointer rounded-full"><label>{busy ? <Loader2 className="animate-spin" /> : <Camera />}{p.avatar_url ? "Заменить фото" : "Загрузить фото"}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void avatar(e.target.files?.[0]); e.target.value = ""; }} /></label></Button></div>
    </AccountCard>
    <form key={q.data?.id ?? "new"} onSubmit={submit} className="mt-5 grid gap-5">
     <AccountCard title="Контакты" hint="Эти данные подставляются в заявку на покупку.">
      <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs sm:col-span-2">ФИО<Input name="full_name" maxLength={100} defaultValue={p.full_name} autoComplete="name" className="mt-1" /></label>
      <label className="text-xs">Телефон<Input name="phone" type="tel" maxLength={30} defaultValue={p.phone} autoComplete="tel" className="mt-1" /></label>
      <label className="text-xs">Почта аккаунта<Input value={user?.email ?? ""} readOnly disabled className="mt-1" /></label>
      </div>
     </AccountCard>
     {deliveryAllowed ? <AccountCard title="Адрес доставки" hint="Адрес по умолчанию. Для конкретной покупки нажмите «Указать доставку» в заказе.">
      <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs">Город<Input name="city" maxLength={100} defaultValue={p.city} autoComplete="address-level2" className="mt-1" /></label>
      <label className="text-xs">Индекс<Input name="postal_code" maxLength={20} defaultValue={p.postal_code} autoComplete="postal-code" className="mt-1" /></label>
      <label className="text-xs sm:col-span-2">Адрес доставки<Input name="address" maxLength={500} defaultValue={p.address} autoComplete="street-address" className="mt-1" /></label>
      </div>
     </AccountCard> : <p className="text-xs leading-6 text-muted-foreground">Адрес доставки можно указать после подтверждения покупки Юлией. Сейчас достаточно ваших контактов.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{note && <p role="status" className="text-sm text-primary">{note}</p>}
      <Button type="submit" disabled={busy || q.isLoading} className="w-fit rounded-full px-6">{busy ? <Loader2 className="animate-spin" /> : <Save />}Сохранить</Button>
    </form><AccountPrivacy /></section>;
}
