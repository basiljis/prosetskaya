import { expect, it } from "vitest";
import { purchaseSchema } from "./purchase";
const v = { artworkId: "reflection", name: "Иван", phone: "+79990000000", email: "buyer@example.com", contactMethod: "phone", consent: true };
it("requires buyer contact details and consent even without an account", () => {
  expect(purchaseSchema.safeParse(v).success).toBe(true);
  expect(purchaseSchema.safeParse({ ...v, email: "bad" }).success).toBe(false);
  expect(purchaseSchema.safeParse({ ...v, phone: "" }).success).toBe(false);
  expect(purchaseSchema.safeParse({ ...v, consent: false }).success).toBe(false);
});
it("requires a Telegram contact when that is the preferred reply method", () => {
  expect(purchaseSchema.safeParse({ ...v, contactMethod: "telegram" }).success).toBe(false);
  expect(purchaseSchema.safeParse({ ...v, contactMethod: "telegram", messenger: "@buyer" }).success).toBe(true);
});
