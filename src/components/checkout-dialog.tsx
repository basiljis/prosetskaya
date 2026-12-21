import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useIdentity } from "@/hooks/use-identity";
import { db, type Profile } from "@/lib/extra-db";
import { createOrder } from "@/lib/shop.functions";
import { purchaseComment, purchaseSchema } from "@/lib/purchase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { rub } from "@/lib/shop";
import type { Artwork } from "@/lib/artworks";

export function CheckoutDialog({ work, price, online, onClose }: { work: Artwork; price: number | null; online: boolean; onClose: () => void }) {
  const qc = useQueryClient(); const submitOrder = useServerFn(createOrder); const user = useIdentity();
  const [mode, setMode] = useState("guest"); const [method, setMethod] = useState<"invoice" | "online">("invoice");
  const [error, setError] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false); const [en, setEn] = useState(false);
  useEffect(() => setEn(localStorage.getItem("prosetskaya-lang") === "en"), []);
  const profile = useQuery({ queryKey: ["purchase-profile", user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return null; const { data } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle(); return data as Profile | null;
  } }).data;
  const touched = useRef(new Set<string>());
  const [details, setDetails] = useState({ name: "", phone: "", email: "", city: "", address: "", postalCode: "" });
  useEffect(() => {
    const defaults = { name: profile?.full_name ?? user?.name ?? "", phone: profile?.phone ?? "", email: user?.email ?? "", city: profile?.city ?? "", address: profile?.address ?? "", postalCode: profile?.postal_code ?? "" };
    setDetails((previous) => Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, touched.current.has(key) ? previous[key as keyof typeof previous] : value])) as typeof previous);
  }, [profile, user?.id, user?.email, user?.name]);
  const detail = (key: keyof typeof details) => ({ value: details[key], onChange: (e: ChangeEvent<HTMLInputElement>) => { touched.current.add(key); setDetails((previous) => ({ ...previous, [key]: e.target.value })); } });
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setError("");
    const parsed = purchaseSchema.safeParse({ artworkId: work.id, name: f.get("name"), phone: f.get("phone"), email: f.get("email"), company: f.get("company"), contactMethod: f.get("contactMethod"), messenger: f.get("messenger"), city: f.get("city"), address: f.get("address"), postalCode: f.get("postalCode"), comment: f.get("comment"), consent: f.get("consent") === "on" });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Проверьте поля"); return; }
    setBusy(true); const v = parsed.data;
    try {
      if (method === "online" && user) {
        const res = await submitOrder({ data: { artworkId: work.id, artworkTitle: work.ru, method, name: v.name, phone: v.phone, email: v.email, company: v.company, comment: purchaseComment(v).slice(0, 1000), returnUrl: `${window.location.origin}/account` } });
        if (!res.ok) throw new Error(res.error);
        if ("paymentUrl" in res && res.paymentUrl) { window.location.assign(res.paymentUrl); return; }
      } else {
        const { error: err } = await db.rpc("submit_purchase_request", { _artwork_id: work.id, _name: v.name, _phone: v.phone, _email: v.email, _company: v.company, _contact_method: v.contactMethod, _messenger: v.messenger, _city: v.city, _address: v.address, _postal_code: v.postalCode, _comment: v.comment });
        if (err) throw new Error(err.code === "PGRST202" ? "Отправка заявки ещё не настроена. Попробуйте позже." : "Не удалось отправить заявку. Проверьте контакты или повторите позже.");
      }
      ["shop", "account", "admin", "bell"].forEach((k) => { void qc.invalidateQueries({ queryKey: [k] }); }); setDone(true);
    } catch (x) { setError(x instanceof Error ? x.message : "Заявка не отправлена."); } finally { setBusy(false); }
  };
  return <Dialog.Root open onOpenChange={(o) => !o && onClose()}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[95] bg-foreground/50 backdrop-blur-sm" />
    <Dialog.Content className="fixed left-1/2 top-1/2 z-[96] max-h-[92dvh] w-[min(94vw,620px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto bg-background p-5 text-foreground shadow-2xl sm:p-8">
      <Dialog.Close asChild><Button variant="editorial" size="icon" className="absolute right-2 top-2" aria-label={en ? "Close" : "Закрыть"}><X /></Button></Dialog.Close>
      <div className="flex gap-4 pr-5"><img src={work.image} alt="" className="h-20 w-16 shrink-0 object-contain" /><div><Dialog.Title className="font-display text-2xl sm:text-3xl">{en ? work.en : work.ru}</Dialog.Title><Dialog.Description className="mt-1 text-xs text-muted-foreground">{en ? work.mediumEn : work.mediumRu} · {work.size} · {price ? rub(price) : en ? "Price on request" : "Цена по запросу"}</Dialog.Description></div></div>
      {done ? <div className="mt-6"><p role="status" className="text-sm leading-7">{en ? "Your request has been sent. Yulia will contact you." : "Заявка отправлена. Юлия свяжется с вами."}</p>{user && <Button asChild variant="editorial" className="mt-4 px-0"><Link to="/account">{en ? "My orders" : "Мои заказы"}</Link></Button>}</div> : <>
        {!user && <div className="mt-6 grid grid-cols-2 gap-2" role="group" aria-label="Способ оформления"><Button variant={mode === "guest" ? "default" : "outline"} onClick={() => setMode("guest")} className="h-auto whitespace-normal py-3 text-xs">{en ? "Without registration" : "Без регистрации"}</Button><Button variant={mode === "account" ? "default" : "outline"} onClick={() => setMode("account")} className="h-auto whitespace-normal py-3 text-xs">{en ? "With an account" : "С личным кабинетом"}</Button></div>}
        {mode === "account" && !user ? <div className="mt-5"><Button asChild className="w-full"><Link to="/auth" onClick={() => { sessionStorage.setItem("after-login", "/#works"); sessionStorage.setItem("purchase-work", work.id); }}>{en ? "Sign in or register" : "Войти или зарегистрироваться"}</Link></Button></div> : <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
          {user && online && !!price && <div className="flex gap-2 sm:col-span-2"><Button type="button" variant={method === "invoice" ? "default" : "outline"} onClick={() => setMethod("invoice")} className="flex-1 text-xs">{en ? "Contract and invoice" : "Договор и счёт"}</Button><Button type="button" variant={method === "online" ? "default" : "outline"} onClick={() => setMethod("online")} className="flex-1 text-xs">{en ? "Pay online" : "Онлайн-оплата"}</Button></div>}
          <label className="text-xs sm:col-span-2">{en ? "Full name" : "ФИО"}<Input name="name" required maxLength={100} {...detail("name")} autoComplete="name" className="mt-1" /></label>
          <label className="text-xs">{en ? "Phone" : "Телефон"}<Input name="phone" type="tel" required maxLength={30} {...detail("phone")} autoComplete="tel" className="mt-1" /></label>
          <label className="text-xs">{en ? "Email" : "Почта"}<Input name="email" type="email" required maxLength={255} {...detail("email")} autoComplete="email" className="mt-1" /></label>
          <label className="text-xs">{en ? "Preferred contact" : "Как связаться"}<select name="contactMethod" className="mt-1 h-9 w-full border border-input bg-background px-2"><option value="phone">{en ? "Phone" : "Телефон"}</option><option value="email">{en ? "Email" : "Почта"}</option><option value="telegram">Telegram</option><option value="whatsapp">WhatsApp</option></select></label>
          <label className="text-xs">{en ? "Messenger contact" : "Контакт в мессенджере"}<Input name="messenger" maxLength={100} placeholder="@username / +7…" className="mt-1" /></label>
          <label className="text-xs">{en ? "City" : "Город доставки"}<Input name="city" maxLength={100} {...detail("city")} autoComplete="address-level2" className="mt-1" /></label>
          <label className="text-xs">{en ? "Postal code" : "Индекс"}<Input name="postalCode" maxLength={20} {...detail("postalCode")} autoComplete="postal-code" className="mt-1" /></label>
          <label className="text-xs sm:col-span-2">{en ? "Delivery address" : "Адрес доставки (если известен)"}<Input name="address" maxLength={500} {...detail("address")} autoComplete="street-address" className="mt-1" /></label>
          <label className="text-xs sm:col-span-2">{en ? "Company (optional)" : "Компания (для счёта на юрлицо)"}<Input name="company" maxLength={200} className="mt-1" /></label>
          <label className="text-xs sm:col-span-2">{en ? "Comment" : "Комментарий"}<Textarea name="comment" maxLength={1000} rows={2} className="mt-1" /></label>
          <label className="flex items-start gap-2 text-xs text-muted-foreground sm:col-span-2"><input name="consent" type="checkbox" required className="mt-0.5" /><span>{en ? "I accept the " : "Согласен(на) с "}<Link to="/data-consent" target="_blank" className="underline">{en ? "personal data processing" : "обработкой персональных данных"}</Link></span></label>
          <p className="text-xs text-muted-foreground sm:col-span-2"><Link to="/payment-terms" target="_blank" className="underline">{en ? "Purchase, payment and refund terms" : "Условия покупки, оплаты и возврата"}</Link></p>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <Button type="submit" disabled={busy} className="sm:col-span-2">{busy && <Loader2 className="animate-spin" />}{method === "online" ? `${en ? "Pay" : "Оплатить"} ${rub(price)}` : en ? "Send request" : "Отправить заявку"}</Button>
        </form>}
      </>}
    </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
