import { AdminDeletions } from "@/components/admin-deletions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, RefreshCw } from "lucide-react";
import { loadContactMessages, readContactMessage } from "@/lib/admin";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { isProjectRequest } from "@/lib/admin-filters";
export function AdminMessages({ kind = "messages" }: { kind?: "messages" | "projects" }) {
  const q = useQuery({ queryKey: ["contact-messages"], queryFn: loadContactMessages, refetchInterval: 15000 }); const qc = useQueryClient(); const [err, setErr] = useState("");
  const read = async (id: string) => { try { await readContactMessage(id); void qc.invalidateQueries({ queryKey: ["contact-messages"] }); } catch { setErr("Не удалось отметить прочитанным."); } };
  return <section><h2 className="font-display text-3xl">{kind === "projects" ? "Заявки на спецпроекты" : "Входящие сообщения"}</h2>{q.isError && <p role="alert" className="mt-5 text-sm text-destructive">Сообщения пока недоступны: выполните 06_contact_purchase.sql в вашей базе.<Button variant="editorial" size="icon" title="Повторить" onClick={() => void q.refetch()}><RefreshCw /></Button></p>}{err && <p role="alert">{err}</p>}
    <ul className="mt-6 border-t border-border">{q.data?.filter((m) => isProjectRequest(m) === (kind === "projects")).map((m) => <li key={m.id} className="border-b border-border py-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium">{m.name}{!m.is_read && <span className="ml-2 text-xs text-primary">Новое</span>}</p><p className="mt-1 break-words text-xs text-muted-foreground">{m.contact} · {new Date(m.created_at).toLocaleString("ru-RU")}</p></div>{!m.is_read && <Button variant="outline" size="icon" title="Отметить прочитанным" aria-label="Отметить прочитанным" onClick={() => void read(m.id)}><Check /></Button>}</div>{m.topic && <p className="mt-3 text-xs text-primary">{m.topic}</p>}<p className="mt-3 whitespace-pre-line break-words text-sm leading-7">{m.message}</p></li>)}</ul>{q.data?.filter((m) => isProjectRequest(m) === (kind === "projects")).length === 0 && <p className="mt-6 text-sm text-muted-foreground">Сообщений пока нет.</p>}
    {kind === "messages" && <AdminDeletions />}
  </section>;
}
