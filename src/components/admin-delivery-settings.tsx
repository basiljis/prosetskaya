import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/extra-db";
import { z } from "zod";
import { letterSamples } from "@/lib/email-letters";
import { SITE_URL } from "@/lib/email-layout";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { testSmtpNotice } from "@/lib/request-notices.functions";
const schema = z.object({ sender_email: z.union([z.literal(""), z.string().email().max(255)]), telegram_chat_id: z.string().trim().max(100) });
export function AdminDeliverySettings() {
  const testSmtp = useServerFn(testSmtpNotice);
  const test = useMutation({ mutationFn: () => testSmtp(), onSuccess: (result) => { setError(result.ok ? "" : result.message); setNote(result.ok ? result.message : ""); }, onError: () => { setError("Проверка не завершена. Проверьте вход в админ-панель и настройки Timeweb."); } });
  const [error, setError] = useState(""); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false); const samples = letterSamples(); const [sample, setSample] = useState(samples[0]!.id);
  const q = useQuery({ queryKey: ["notification-settings"], queryFn: async () => { const { data, error } = await db.from("notification_settings").select("sender_email,telegram_chat_id").eq("id", 1).single(); if (error) throw error; return data as { sender_email: string; telegram_chat_id: string }; } });
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const v = schema.safeParse({ sender_email: f.get("sender_email"), telegram_chat_id: f.get("telegram_chat_id") }); if (!v.success) { setError("Проверьте почтовый адрес."); return; }
    setBusy(true); setError(""); setNote(""); const { data, error } = await db.from("notification_settings").update(v.data).eq("id", 1).select("id").single(); setBusy(false);
    if (error || !data) setError("Не удалось сохранить. Выполните 07_notification_settings.sql."); else { setNote("Данные сохранены. Почта отправляется через SMTP Timeweb с защищёнными настройками сервера."); void q.refetch(); }
  };
  return <section className="max-w-2xl"><h2 className="font-display text-3xl">Почта и Telegram</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Сообщения, заявки на спецпроекты и покупку сохраняются в разделе «Заявки» и отправляются на почту через SMTP Timeweb. Если отправка письма не удалась, заявка остаётся в кабинете. Автоматическая почта работает на сервере Timeweb после обновления приложения и добавления SMTP_PASSWORD; в предпросмотре она выключена. Telegram и рассылка пока не подключены.</p>
    <Button type="button" variant="outline" className="mt-4" disabled={test.isPending} onClick={() => test.mutate()}>{test.isPending ? "Отправляю…" : "Отправить проверочное уведомление"}</Button>
    <form key={q.data?.sender_email ?? "new"} onSubmit={save} className="mt-6 space-y-4"><label className="block text-xs">Почта отправителя<Input name="sender_email" type="email" defaultValue={q.data?.sender_email} maxLength={255} className="mt-1" /></label><label className="block text-xs">Получатель Telegram (chat ID)<Input name="telegram_chat_id" defaultValue={q.data?.telegram_chat_id} maxLength={100} className="mt-1" /></label><p className="text-xs text-muted-foreground">Секретный токен бота не вводите здесь: он настраивается отдельно на сервере.</p>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{note && <p role="status" className="text-sm text-primary">{note}</p>}<Button disabled={busy} type="submit">Сохранить</Button></form>
    <div className="mt-12 border-t border-border pt-8"><h3 className="font-display text-2xl">Оформление писем</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Все письма оформлены в стиле сайта, ссылки в них ведут на {SITE_URL.replace("https://", "")}.</p>
      <label className="mt-4 block text-xs">Образец письма<select value={sample} onChange={(e) => setSample(e.target.value)} className="mt-1 block h-10 w-full border border-input bg-background px-3 text-sm">{samples.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      <iframe title="Образец письма" sandbox="" srcDoc={samples.find((s) => s.id === sample)?.html ?? ""} className="mt-4 h-[70vh] w-full border border-border bg-background" /></div>
  </section>;
}
