import { z } from "zod";

/** A pending payment is not an explicit confirmation from the artist. */
export function canAddOrderDelivery(status: string) {
  return status === "confirmed" || status === "paid";
}

export const orderDeliverySchema = z.object({
  orderId: z.string().uuid(),
  city: z.string().trim().min(1, "Укажите город доставки").max(100),
  address: z.string().trim().min(1, "Укажите адрес доставки").max(500),
  postalCode: z.string().trim().max(20).default(""),
  company: z.string().trim().max(200).default(""),
});
export type OrderDeliveryInput = z.infer<typeof orderDeliverySchema>;

/** These columns belong to external SQL exports and may be absent in earlier databases. */
export function readOrderDelivery(order: unknown) {
  const row = typeof order === "object" && order !== null ? order as Record<string, unknown> : {};
  const text = (key: string) => typeof row[key] === "string" ? row[key] as string : "";
  return { delivery_city: text("delivery_city"), delivery_address: text("delivery_address"), postal_code: text("postal_code") };
}
