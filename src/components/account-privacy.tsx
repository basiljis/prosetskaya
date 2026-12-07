import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/extra-db";
import { useIdentity } from "@/hooks/use-identity";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export function AccountPrivacy() {
  const user = useIdentity(); const [open, setOpen] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ["my-deletion-request", user?.id], enabled: !!user, queryFn: async () => { if (!user) return null; const { data, error } = await db.from("deletion_requests").select("id,status").eq("user_id", user.id).eq("status", "pending").maybeSingle(); if (error) throw error; return data as { id: string; status: string } | null; } });
  const request = async () => { if (!user) return; setBusy(true); setError(""); const { error } = await db.from("deletion_requests").insert({ user_id: user.id }); setBusy(false); if (error) setError("Запрос не отправлен: требуется обновление базы."); else { setOpen(false); void q.refetch(); } };
  return <section className="mt-10 border-t border-border pt-6"><h2 className="font-display text-2xl">Согласия и персональные данные</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">Для отзыва согласия на обработку данных и удаления аккаунта направьте запрос администратору. Документы о покупке могут храниться на отдельном законном основании.</p><Link to="/data-consent" className="mt-3 inline-block text-xs underline">Согласие на обработку данных</Link><div className="mt-5">{q.data ? <p role="status" className="text-sm text-primary">Запрос удаления отправлен администратору.</p> : <Button variant="outline" onClick={() => setOpen(true)}>Отозвать согласие и запросить удаление</Button>}</div>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogTitle>Запросить удаление аккаунта?</DialogTitle><DialogDescription>Администратор получит запрос на удаление профиля, избранного, фото интерьеров и подписки. Документы о заказах требуют отдельной проверки сроков хранения.</DialogDescription>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex gap-3"><Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button><Button disabled={busy} onClick={() => void request()}>Подтвердить запрос</Button></div></DialogContent></Dialog>
  </section>;
}
