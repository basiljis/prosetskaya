import { z } from "zod";
export const purchaseSchema = z.object({
  artworkId: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1, "Укажите имя").max(100),
  phone: z.string().trim().min(5, "Укажите телефон").max(30),
  email: z.string().trim().email("Укажите корректную почту").max(255),
  company: z.string().trim().max(200).default(""),
  contactMethod: z.enum(["phone", "email", "telegram", "whatsapp"]),
  messenger: z.string().trim().max(100).default(""),
  city: z.string().trim().max(100).default(""),
  address: z.string().trim().max(500).default(""),
  postalCode: z.string().trim().max(20).default(""),
  comment: z.string().trim().max(1000).default(""),
  consent: z.literal(true, { message: "Подтвердите согласие с политикой" }),
}).refine((v) => v.contactMethod !== "telegram" || !!v.messenger, { path: ["messenger"], message: "Укажите контакт Telegram" });
export type PurchaseInput = z.infer<typeof purchaseSchema>;
export function purchaseComment(v: PurchaseInput) {
  return [`Связь: ${v.contactMethod}${v.messenger ? ` · ${v.messenger}` : ""}`, `Доставка: ${[v.postalCode, v.city, v.address].filter(Boolean).join(", ") || "уточнить"}`, v.comment].filter(Boolean).join("\n");
}
