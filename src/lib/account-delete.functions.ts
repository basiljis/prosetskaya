import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/lib/backend/auth-middleware";
/** Admin confirms an owner's deletion request; never accepts an arbitrary unrequested user. */
export const deleteRequestedAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: { requestId: string }) => z.object({ requestId: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Нет доступа.");
    const { supabaseAdmin } = await import("@/lib/backend/client.server");
    const db = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;
    const { data: req, error } = await db.from("deletion_requests").select("user_id,status").eq("id", data.requestId).single();
    if (error || !req || req.status !== "pending" || req.user_id === context.userId) throw new Error("Запрос удаления недоступен.");
    const { data: u, error: ue } = await db.auth.admin.getUserById(req.user_id); if (ue || !u.user) throw new Error("Аккаунт не найден.");
    // Financial records require individual review before erasing an account with orders.
    const { count, error: oe } = await db.from("orders").select("id", { count: "exact", head: true }).eq("user_id", req.user_id);
    if (oe || (count ?? 0) > 0) throw new Error("У пользователя есть заказы: сначала проверьте обязательные сроки хранения документов.");
    const { data: files, error: fe } = await db.storage.from("artworks").list(`users/${req.user_id}`, { limit: 1000 });
    if (fe) throw new Error("Не удалось проверить фотографии.");
    if (files?.length) { const { error } = await db.storage.from("artworks").remove(files.map((f) => `users/${req.user_id}/${f.name}`)); if (error) throw new Error("Не удалось удалить фотографии."); }
    for (const table of ["saved_interiors", "favorites"]) { const { error } = await db.from(table).delete().eq("user_id", req.user_id); if (error) throw new Error("Не удалось удалить данные."); }
    if (u.user.email) {
      for (const table of ["subscribers", "contact_messages"]) { const { error } = await db.from(table).delete().eq(table === "subscribers" ? "email" : "contact", u.user.email); if (error) throw new Error("Не удалось удалить контакты."); }
    }
    const { error: de } = await db.auth.admin.deleteUser(req.user_id); if (de) throw new Error("Не удалось удалить аккаунт.");
    const { error: re } = await db.from("deletion_requests").update({ status: "completed" }).eq("id", data.requestId); if (re) throw new Error("Аккаунт удалён, но статус запроса не обновился.");
    return { ok: true };
  });
