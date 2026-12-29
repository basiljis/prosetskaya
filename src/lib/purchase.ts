import { z } from "zod";
export const purchaseSchema = z.object({
  artworkId: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1, "Укажите имя").max(100),
  phone: z.string().trim().min(5, "Укажите телефон").max(30),
  email: z.string().trim().email("Укажите корректную почту").max(255),
  contactMethod: z.enum(["phone", "email", "telegram", "whatsapp"]),
  messenger: z.string().trim().max(100).default(""),
  comment: z.string().trim().max(1000).default(""),
  consent: z.literal(true, { message: "Подтвердите согласие с политикой" }),
}).refine((v) => v.contactMethod !== "telegram" || !!v.messenger, { path: ["messenger"], message: "Укажите контакт Telegram" }).transform((contact) => ({ ...contact, company: "", city: "", address: "", postalCode: "" }));
export type PurchaseInput = z.infer<typeof purchaseSchema>;
export function purchaseComment(v: PurchaseInput) {
  return [`Связь: ${v.contactMethod}${v.messenger ? ` · ${v.messenger}` : ""}`, v.comment].filter(Boolean).join("\n");
}
