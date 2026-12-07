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

const schema = z.object({ full_name: z.string().trim().max(100), phone: z.string().trim().max(30), city: z.string().trim().max(100), postal_code: z.string().trim().max(20), address: z.string().trim().max(500) });
export function AccountProfile() {
  const user = useIdentity(); const qc = useQueryClient(); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [note, setNote] = useState("");
  const q = useQuery({ queryKey: ["profile", user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return null; const { data, error } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle(); if (error) throw error; return data as Profile | null;
  } });
  const p = q.data ?? EMPTY_PROFILE;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!user) return; setError(""); setNote("");
    const f = new FormData(e.currentTarget); const v = schema.safeParse(Object.fromEntries(["full_name", "phone", "city", "postal_code", "address"].map((k) => [k, f.get(k) ?? ""])));
    if (!v.success) { setError("Проверьте поля."); return; } setBusy(true);
    try { const { error } = await db.from("profiles").upsert({ id: user.id, ...v.data, avatar_url: p.avatar_url }); if (error) throw error; setNote("Данные сохранены"); await Promise.all([qc.invalidateQueries({ queryKey: ["profile"] }), qc.invalidateQueries({ queryKey: ["identity"] }), qc.invalidateQueries({ queryKey: ["purchase-profile"] })]); }
    catch { setError("Не удалось сохранить данные. Проверьте настройку базы."); } finally { setBusy(false); }
  };
  const avatar = async (file?: File) => {
    if (!file || !user) return; setBusy(true); setError("");
    try { const { url } = await uploadUserImage(file, "avatar"); const { error } = await db.from("profiles").upsert({ id: user.id, ...p, avatar_url: url }); if (error) throw error; await Promise.all([qc.invalidateQueries({ queryKey: ["profile"] }), qc.invalidateQueries({ queryKey: ["identity"] })]); setNote("Фото сохранено"); }
    catch { setError("Не удалось сохранить фото."); } finally { setBusy(false); }
  };
  return <section className="max-w-3xl"><h2 className="font-display text-3xl">Персональные данные</h2>
    {q.isError && <p role="alert" className="mt-4 text-sm text-destructive">Персональные данные пока недоступны: требуется обновление базы.</p>}
    <div className="mt-6 flex items-center gap-5"><div className="grid size-20 shrink-0 place-items-center rounded-full border border-border">{p.avatar_url ? <img src={p.avatar_url} alt="Ваше фото" className="size-20 rounded-full object-cover" /> : <Camera className="text-muted-foreground" />}</div><label className="cursor-pointer text-xs"><span className="border-b border-foreground pb-1">Загрузить фото</span><input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => void avatar(e.target.files?.[0])} /></label></div>
    <p className="mt-5 text-xs text-muted-foreground">Почта аккаунта: {user?.email}</p>
    <form key={q.data?.id ?? "new"} onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
      <label className="text-xs sm:col-span-2">ФИО<Input name="full_name" maxLength={100} defaultValue={p.full_name} autoComplete="name" className="mt-1" /></label>
      <label className="text-xs">Телефон<Input name="phone" type="tel" maxLength={30} defaultValue={p.phone} autoComplete="tel" className="mt-1" /></label>
      <label className="text-xs">Город<Input name="city" maxLength={100} defaultValue={p.city} autoComplete="address-level2" className="mt-1" /></label>
      <label className="text-xs">Индекс<Input name="postal_code" maxLength={20} defaultValue={p.postal_code} autoComplete="postal-code" className="mt-1" /></label>
      <label className="text-xs sm:col-span-2">Адрес доставки<Input name="address" maxLength={500} defaultValue={p.address} autoComplete="street-address" className="mt-1" /></label>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}{note && <p role="status" className="text-sm text-primary sm:col-span-2">{note}</p>}
      <Button type="submit" disabled={busy || q.isLoading} className="w-fit">{busy ? <Loader2 className="animate-spin" /> : <Save />}Сохранить</Button>
    </form><AccountPrivacy /></section>;
}
