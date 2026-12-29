import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/lib/backend/auth-middleware";

const orderSchema = z.object({
  artworkId: z.string().min(1).max(80),
  artworkTitle: z.string().min(1).max(200),
  method: z.enum(["invoice", "online"]),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(255),
  company: z.string().trim().max(200).default(""),
  comment: z.string().trim().max(1000).default(""),
  returnUrl: z.string().url().max(500),
});

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof orderSchema>) => orderSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [settingsResult, priceResult] = await Promise.all([
      supabase.from("site_settings").select("show_prices, online_payment_enabled").eq("id", 1).single(),
      supabase.from("artwork_prices").select("price").eq("artwork_id", data.artworkId).maybeSingle(),
    ]);
    if (settingsResult.error || priceResult.error) return { ok: false as const, error: "Не удалось проверить настройки оплаты и цену картины. Повторите позже." };
    const settings = settingsResult.data;
    const amount = priceResult.data?.price ?? null;
    let paymentSetup: { db: import("@supabase/supabase-js").SupabaseClient; creds: { shop: string; key: string } } | null = null;
    if (data.method === "online") {
      try {
        const { paymentAdmin, readPaymentCredentials } = await import("@/lib/yookassa.server");
        const db = await paymentAdmin(); const creds = await readPaymentCredentials(db);
        paymentSetup = { db, creds };
      } catch (err) { return { ok: false as const, error: err instanceof Error ? err.message : "Не удалось проверить кассу." }; }
    }
    if (data.method === "online" && (!settings?.online_payment_enabled || !amount)) {
      return { ok: false as const, error: "Онлайн-оплата для этой работы пока недоступна. Выберите оформление по договору и счёту." };
    }
    const { data: order, error } = await supabase.from("orders").insert({
      user_id: userId, artwork_id: data.artworkId, artwork_title: data.artworkTitle, method: data.method,
      amount, customer_name: data.name, customer_phone: data.phone, customer_email: data.email,
      company: data.company, comment: data.comment,
    }).select("id").single();
    if (error || !order) {
      return { ok: false as const, error: error?.code === "23505" ? "Эту работу уже заказали." : "Не удалось оформить заказ. Попробуйте ещё раз." };
    }
    const { notifyOwner } = await import("@/lib/smtp.server");
    const { purchaseNoticeHtml } = await import("@/lib/email-letters");
    await notifyOwner("Новая заявка на покупку — Галерея Юлии Просецкой", purchaseNoticeHtml({ artworkTitle: data.artworkTitle, name: data.name, email: data.email, phone: data.phone, comment: data.comment }), order.id);
    if (data.method === "invoice") return { ok: true as const, orderId: order.id };

    if (!paymentSetup) return { ok: false as const, error: "Не удалось проверить кассу." };
    const { db, creds } = paymentSetup;
    try {
      const { yookassaRequest } = await import("@/lib/yookassa.server");
      const { getRequest } = await import("@tanstack/react-start/server");
      const returnUrl = new URL("/account?tab=orders", getRequest().url).href;
      const payment = await yookassaRequest(creds, "payments", { idempotence: order.id, body: {
        amount: { value: (amount ?? 0).toFixed(2), currency: "RUB" }, capture: true,
        confirmation: { type: "redirect", return_url: returnUrl },
        description: `Картина «${data.artworkTitle}»`.slice(0, 128), metadata: { order_id: order.id },
      } });
      if (!payment.id || !payment.confirmation?.confirmation_url) throw new Error("ЮKassa не вернула ссылку на оплату. Заказ сохранён в кабинете.");
      const { data: linked, error: saveError } = await db.from("orders").update({ payment_id: payment.id, status: "awaiting_payment" }).eq("id", order.id).in("status", ["new", "confirmed", "awaiting_payment"]).select("id").maybeSingle();
      if (saveError || !linked) throw new Error("Платёж создан, но не связан с заказом. Не повторяйте оплату: обратитесь к Юлии с номером заказа.");
      return { ok: true as const, orderId: order.id, paymentUrl: payment.confirmation.confirmation_url };
    } catch (err) {
      // An uncertain provider response may already have created a payable payment. Keep the reservation.
      return { ok: false as const, error: err instanceof Error ? err.message : "Не удалось создать платёж. Заказ сохранён в кабинете." };
    }
  });

export const manageOrderPayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: { orderId: string; action: "resume" | "cancel" }) => z.object({ orderId: z.string().uuid(), action: z.enum(["resume", "cancel"]) }).parse(v))
  .handler(async ({ data, context }) => {
    try {
      const { canManageUnpaidOrder, paymentOrderStatus, canReleaseReservation } = await import("@/lib/order-payment");
      const { data: order, error } = await context.supabase.from("orders").select("*").eq("id", data.orderId).eq("user_id", context.userId).single();
      if (error || !order) throw new Error("Заказ не найден или недоступен.");
      if (!canManageUnpaidOrder(order)) throw new Error("Этот заказ уже оплачен, завершён или отменён. Обновите страницу.");
      const { paymentAdmin, readPaymentCredentials, yookassaRequest } = await import("@/lib/yookassa.server");
      const db = await paymentAdmin();
      const update = async (status: string) => {
        const { data: changed, error } = await db.from("orders").update({ status }).eq("id", order.id).eq("user_id", context.userId).in("status", ["new", "confirmed", "awaiting_payment"]).select("id").maybeSingle();
        if (error || !changed) throw new Error("Статус заказа изменился. Обновите страницу перед повторной попыткой.");
      };
      if (order.payment_id) {
        const creds = await readPaymentCredentials(db);
        let payment = await yookassaRequest(creds, `payments/${order.payment_id}`);
        if (payment.id !== order.payment_id || !payment.status || payment.metadata?.order_id !== order.id || payment.amount?.currency !== "RUB" || Number(payment.amount.value) !== order.amount) throw new Error("Не удалось проверить связь платежа с заказом. Обратитесь к Юлии.");
        if (payment.status === "succeeded") { await update("paid"); return { ok: true as const, message: "Заказ уже оплачен. Статус обновлён." }; }
        if (data.action === "cancel" && payment.status === "waiting_for_capture") payment = await yookassaRequest(creds, `payments/${order.payment_id}/cancel`, { body: {}, idempotence: `cancel-${order.id}` });
        const status = paymentOrderStatus(payment.status ?? "");
        if (status) { await update(status); return { ok: true as const, message: status === "cancelled" ? "Заказ отменён, бронь снята." : "Заказ оплачен." }; }
        if (data.action === "cancel" && !canReleaseReservation(payment.status ?? "unknown")) throw new Error("ЮKassa ещё ожидает подтверждение платежа и не позволяет отменить его сейчас. Бронь останется до отмены платежа кассой. Напишите Юлии для помощи.");
        if (data.action === "resume" && payment.status === "pending" && payment.confirmation?.confirmation_url) return { ok: true as const, paymentUrl: payment.confirmation.confirmation_url, message: "Продолжить оплату" };
        throw new Error("Платёж обрабатывается. Не оплачивайте повторно, обновите заказ позже.");
      }
      if (data.action === "cancel" && order.method === "online") throw new Error("Сначала нажмите «Продолжить оплату», чтобы проверить созданный платёж. Бронь сохранена до подтверждённой отмены в ЮKassa.");
      if (data.action === "cancel") { await update("cancelled"); return { ok: true as const, message: "Заказ отменён, бронь снята." }; }
      if (order.method !== "online" || !order.amount) throw new Error("Для этого заказа оплата согласуется с Юлией по договору и счёту.");
      const creds = await readPaymentCredentials(db);
      const { getRequest } = await import("@tanstack/react-start/server");
      const payment = await yookassaRequest(creds, "payments", { idempotence: order.id, body: {
        amount: { value: order.amount.toFixed(2), currency: "RUB" }, capture: true,
        confirmation: { type: "redirect", return_url: new URL("/account?tab=orders", getRequest().url).href },
        description: `Картина «${order.artwork_title}»`.slice(0, 128), metadata: { order_id: order.id },
      } });
      if (!payment.id || !payment.confirmation?.confirmation_url) throw new Error("ЮKassa не вернула ссылку. Повторите позже.");
      const { data: linked, error: pe } = await db.from("orders").update({ payment_id: payment.id, status: "awaiting_payment" }).eq("id", order.id).in("status", ["new", "confirmed", "awaiting_payment"]).select("id").maybeSingle();
      if (pe || !linked) throw new Error("Не удалось связать платёж с заказом. Не оплачивайте повторно, обратитесь к Юлии.");
      return { ok: true as const, paymentUrl: payment.confirmation.confirmation_url, message: "Продолжить оплату" };
    } catch (err) { return { ok: false as const, error: err instanceof Error ? err.message : "Не удалось обновить заказ." }; }
  });

export const checkPaymentSetup = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !admin) throw new Error("Нет доступа.");
  try {
    const { paymentAdmin, readPaymentCredentials, yookassaRequest } = await import("@/lib/yookassa.server");
    const db = await paymentAdmin(); const creds = await readPaymentCredentials(db);
    await yookassaRequest(creds, "payments?limit=1");
    return { ok: true as const, message: "Сервер подключён к базе, ЮKassa приняла данные магазина. Проверьте, включена ли онлайн-оплата и указана ли цена картины." };
  } catch (err) { return { ok: false as const, error: err instanceof Error ? err.message : "Проверка не завершена." }; }
});
