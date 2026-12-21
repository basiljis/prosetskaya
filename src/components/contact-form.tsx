import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useServerFn } from "@tanstack/react-start";
import { submitContactNotice } from "@/lib/request-notices.functions";
import type { Lang } from "@/lib/artworks";
const schema = z.object({ name: z.string().trim().min(1).max(100), contact: z.string().trim().min(3).max(150), message: z.string().trim().min(1).max(1500), topic: z.string().trim().max(200) });
export function ContactForm({ lang, topics = false, topic = "" }: { lang: Lang; topics?: boolean; topic?: string }) {
  const submitMessage = useServerFn(submitContactNotice);
  const en = lang === "en"; const [error, setError] = useState(""); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false); const qc = useQueryClient();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setError("");
    const parsed = schema.safeParse({ name: f.get("name"), contact: f.get("contact"), message: f.get("message"), topic: topics ? f.get("topic") : topic });
    if (!parsed.success || !f.get("consent")) { setError(en ? "Complete the fields and accept the personal data processing." : "Заполните поля и подтвердите согласие с политикой."); return; }
    setBusy(true);
    try { const v = parsed.data; await submitMessage({ data: { ...v, topic: topics ? `Спецпроект: ${v.topic}` : v.topic, consent: true } }); setSent(true); void qc.invalidateQueries({ queryKey: ["contact-messages"] }); }
    catch { setError(en ? "Could not send the message. Please try later." : "Не удалось отправить сообщение. Попробуйте позже."); } finally { setBusy(false); }
  };
  if (sent) return <p role="status" className="mt-6 text-sm leading-7">{en ? "Your message has been sent to Yulia." : "Сообщение отправлено Юлии."}</p>;
  return <form onSubmit={submit} className="mt-6 grid gap-4">
    <label className="text-xs">{en ? "Name" : "Имя"}<Input name="name" required maxLength={100} autoComplete="name" className="mt-1" /></label>
    <label className="text-xs">{en ? "Email or phone" : "Почта или телефон для ответа"}<Input name="contact" required maxLength={150} className="mt-1" /></label>
    {topics && <label className="text-xs">{en ? "Project" : "Направление проекта"}<select name="topic" className="mt-1 h-10 w-full border border-input bg-background px-2">{(en ? ["Film sets", "Murals", "Interior paintings", "Other project"] : ["Декорации / работа в кино", "Роспись стен", "Картины для интерьера", "Другой проект"]).map((o) => <option key={o}>{o}</option>)}</select></label>}
    <label className="text-xs">{en ? "Message" : "Сообщение"}<Textarea name="message" required maxLength={1500} rows={4} className="mt-1" /></label>
    <label className="flex items-start gap-2 text-xs text-muted-foreground"><input name="consent" type="checkbox" required className="mt-0.5" /><span>{en ? "I agree to the " : "Согласен(на) с "}<Link to="/data-consent" target="_blank" className="underline">{en ? "personal data processing" : "обработкой персональных данных"}</Link></span></label>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{en ? "Send message" : "Отправить сообщение"}</Button>
  </form>;
}
