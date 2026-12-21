import { createFileRoute } from "@tanstack/react-router";

// YooKassa notification. We never trust the body: the payment is re-read from YooKassa with our own credentials.
export const Route = createFileRoute("/api/public/yookassa")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => null)) as { object?: { id?: string } } | null;
        const paymentId = body?.object?.id;
        if (!paymentId || !/^[\w-]{10,64}$/.test(paymentId)) return new Response("bad request", { status: 400 });
        const { supabaseAdmin } = await import("@/lib/backend/client.server");
        const { data: order } = await supabaseAdmin.from("orders").select("id,status,amount").eq("payment_id", paymentId).maybeSingle();
        if (!order) return new Response("ok");
        try {
          const { readPaymentCredentials, yookassaRequest } = await import("@/lib/yookassa.server");
          const { paymentOrderStatus } = await import("@/lib/order-payment");
          const creds = await readPaymentCredentials(supabaseAdmin);
          const payment = await yookassaRequest(creds, `payments/${paymentId}`);
          if (payment.id !== paymentId || payment.metadata?.order_id !== order.id || payment.amount?.currency !== "RUB" || Number(payment.amount.value) !== order.amount) return new Response("invalid payment", { status: 400 });
          const status = paymentOrderStatus(payment.status ?? "");
          if (status) {
            const { error } = await supabaseAdmin.from("orders").update({ status }).eq("id", order.id).in("status", ["new", "awaiting_payment"]);
            if (error) return new Response("retry", { status: 502 });
          }
        } catch { return new Response("retry", { status: 502 }); }
        return new Response("ok");
      },
    },
  },
});
