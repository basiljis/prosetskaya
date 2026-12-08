import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { db } from "@/lib/extra-db";
import { Button } from "@/components/ui/button";
import { deleteRequestedAccount } from "@/lib/account-delete.functions";
export function AdminDeletions() {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const remove = useServerFn(deleteRequestedAccount);
  const q = useQuery({ queryKey: ["deletion-requests"], refetchInterval: 15000, queryFn: async () => { const { data, error } = await db.from("deletion_requests").select("id,user_id,created_at").eq("status", "pending"); if (error) throw error; return data as { id: string; user_id: string; created_at: string }[]; } });
  const run = async (id: string) => { if (!confirm("Удалить аккаунт и его личные данные? Это действие необратимо.")) return; setBusy(true); setError(""); try { await remove({ data: { requestId: id } }); await q.refetch(); } catch (e) { setError(e instanceof Error ? e.message : "Удаление не выполнено."); } finally { setBusy(false); } };
  return <section className="mt-10 border-t border-border pt-6"><h2 className="font-display text-2xl">Запросы удаления данных</h2>{q.isError && <p className="mt-4 text-xs text-muted-foreground">Раздел требует выполнения 08_consent_deletion.sql.</p>}{error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}<ul>{q.data?.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"><p className="text-xs">Запрос от {new Date(r.created_at).toLocaleDateString("ru-RU")} · {r.user_id.slice(0, 8)}</p><Button variant="outline" disabled={busy} onClick={() => void run(r.id)}>Удалить аккаунт и данные</Button></li>)}</ul>{q.data?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Запросов пока нет.</p>}</section>;
}
