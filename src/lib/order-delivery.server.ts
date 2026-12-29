import type { SupabaseClient } from "@supabase/supabase-js";
import { canAddOrderDelivery, type OrderDeliveryInput } from "./order-delivery";

/** The caller's session client keeps RLS in effect; the RPC rechecks owner and status atomically. */
export async function saveOrderDelivery(client: SupabaseClient, userId: string, data: OrderDeliveryInput) {
  const order = await client.from("orders").select("id,status").eq("id", data.orderId).eq("user_id", userId).single();
  if (order.error || !order.data) return { ok: false as const, error: "Заказ не найден или недоступен." };
  if (!canAddOrderDelivery(String(order.data.status))) return { ok: false as const, error: "Данные доставки можно указать после подтверждения покупки Юлией или оплаты." };
  const result = await client.rpc("set_order_delivery", { _order_id: data.orderId, _city: data.city, _address: data.address, _postal_code: data.postalCode, _company: data.company });
  if (result.error) return { ok: false as const, error: result.error.code === "PGRST202" ? "Сохранение доставки пока не подключено. Юлии нужно выполнить SQL 10_order_delivery во внешней базе." : "Не удалось сохранить доставку. Статус заказа мог измениться; обновите страницу." };
  return { ok: true as const };
}
