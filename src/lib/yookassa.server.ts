import type { SupabaseClient } from "@supabase/supabase-js";

export type PaymentCredentials = { shop: string; key: string };
export async function readPaymentCredentials(db: SupabaseClient): Promise<PaymentCredentials> {
  const { data, error } = await db.from("payment_settings").select("yookassa_shop_id,yookassa_secret_key").eq("id", 1).single();
  if (error) throw new Error("Не удалось прочитать настройки кассы. Администратору нужно проверить доступ сайта к базе на хостинге.");
  if (!data?.yookassa_shop_id?.trim() || !data.yookassa_secret_key?.trim()) throw new Error("Данные ЮKassa не заполнены. Администратору нужно сохранить магазин и ключ в настройках оплаты.");
  return { shop: data.yookassa_shop_id.trim(), key: data.yookassa_secret_key.trim() };
}
export type YooPayment = { id?: string; status?: string; amount?: { value: string; currency: string }; metadata?: { order_id?: string }; confirmation?: { confirmation_url?: string } };
export async function yookassaRequest(creds: PaymentCredentials, path: string, options?: { body: unknown; idempotence: string }): Promise<YooPayment> {
  const res = await fetch(`https://api.yookassa.ru/v3/${path}`, {
    method: options ? "POST" : "GET",
    headers: { Authorization: "Basic " + btoa(`${creds.shop}:${creds.key}`), ...(options ? { "Content-Type": "application/json", "Idempotence-Key": options.idempotence } : {}) },
    ...(options ? { body: JSON.stringify(options.body) } : {}),
  });
  const payment = await res.json().catch(() => null) as YooPayment | null;
  if (!res.ok || !payment) throw new Error(res.status === 401 || res.status === 403 ? "ЮKassa отклонила доступ. Администратору нужно проверить магазин и секретный ключ." : "Не удалось получить ответ ЮKassa. Повторите позже: бронь пока сохранена.");
  return payment;
}
export async function paymentAdmin() {
  if (!process.env["EXTERNAL_SUPABASE_SECRET_KEY"]) throw new Error("Сервер сайта не подключён к оплате. Администратору нужно задать EXTERNAL_SUPABASE_SECRET_KEY на хостинге и обновить приложение.");
  const { supabaseAdmin } = await import("@/lib/backend/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}
