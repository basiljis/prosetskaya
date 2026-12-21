import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import { BACKEND_SERVER_URL, BACKEND_PUBLIC_KEY, backendFetch } from "./backend/config";
import { contactNoticeHtml, purchaseNoticeHtml } from "./email-letters";
import { notifyOwner } from "./smtp.server";
import type { PurchaseInput } from "./purchase";

async function requestClient() {
  const header = getRequest().headers.get("authorization");
  const client = createClient(BACKEND_SERVER_URL, BACKEND_PUBLIC_KEY, {
    global: { fetch: backendFetch(BACKEND_PUBLIC_KEY), ...(header?.startsWith("Bearer ") ? { headers: { Authorization: header } } : {}) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if (header?.startsWith("Bearer ")) {
    const { data, error } = await client.auth.getUser(header.slice(7));
    if (error || !data.user) throw new Error("Сессия истекла. Войдите снова или отправьте заявку без регистрации.");
  }
  return client;
}

export async function submitContact(data: { name: string; contact: string; message: string; topic: string }, client?: SupabaseClient) {
  const db = client ?? await requestClient();
  const { data: id, error } = await db.rpc("submit_contact", { _name: data.name, _contact: data.contact, _message: data.message, _topic: data.topic });
  if (error || typeof id !== "string") throw new Error("Не удалось сохранить сообщение. Повторите позже.");
  const emailed = await notifyOwner(data.topic.startsWith("Спецпроект") ? "Новая заявка на спецпроект — Галерея Юлии Просецкой" : "Новое сообщение — Галерея Юлии Просецкой",
    contactNoticeHtml({ name: data.name, email: data.contact.includes("@") ? data.contact : "", phone: data.contact.includes("@") ? "" : data.contact, topic: data.topic, message: data.message }), id);
  return { ok: true as const, emailed };
}

export async function submitPurchase(data: PurchaseInput, client?: SupabaseClient) {
  const db = client ?? await requestClient();
  const { data: work, error: workError } = await db.from("artworks").select("title_ru").eq("id", data.artworkId).single();
  if (workError || !work) throw new Error("Не удалось найти картину. Обновите страницу.");
  const { data: id, error } = await db.rpc("submit_purchase_request", { _artwork_id: data.artworkId, _name: data.name, _phone: data.phone, _email: data.email, _company: data.company, _contact_method: data.contactMethod, _messenger: data.messenger, _city: data.city, _address: data.address, _postal_code: data.postalCode, _comment: data.comment });
  if (error || typeof id !== "string") throw new Error("Не удалось сохранить заявку. Проверьте контакты или повторите позже.");
  const emailed = await notifyOwner("Новая заявка на покупку — Галерея Юлии Просецкой", purchaseNoticeHtml({ artworkTitle: work.title_ru, name: data.name, email: data.email, phone: data.phone, city: data.city, comment: [data.comment, data.address, data.messenger].filter(Boolean).join("\n") }), id);
  return { ok: true as const, emailed };
}

export async function sendTestNotice() {
  const { sendOwnerNotice } = await import("./smtp.server");
  try {
    await sendOwnerNotice("Проверка уведомлений — Галерея Юлии Просецкой", contactNoticeHtml({ name: "Проверка SMTP Timeweb", email: "", topic: "Тест доставки (не настоящая заявка)", message: "Проверочное уведомление о заявке. Реальная заявка не создавалась. Письмо отправлено напрямую через SMTP Timeweb." }), crypto.randomUUID());
    return { ok: true as const, message: "Timeweb принял проверочное письмо. Проверьте входящие и папку «Спам»." };
  } catch { return { ok: false as const, message: "Не удалось отправить письмо. Проверьте SMTP_PASSWORD и SMTP_NODE_RUNTIME на Timeweb; заявкам это не мешает сохраняться в кабинете." }; }
}