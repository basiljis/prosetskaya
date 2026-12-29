import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "./backend/auth-middleware";
import { orderDeliverySchema, type OrderDeliveryInput } from "./order-delivery";

export const setOrderDelivery = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: OrderDeliveryInput) => orderDeliverySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const { saveOrderDelivery } = await import("./order-delivery.server");
    return saveOrderDelivery(context.supabase, context.userId, data);
  });
