import { expect, it } from "vitest";
import { purchaseSchema, purchaseComment } from "./purchase";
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

it("collects no delivery or company details in a new guest or signed-in purchase request", () => {
  const parsed = purchaseSchema.parse({ ...v, city: "Москва", address: "Не собирать сейчас", postalCode: "123456", company: "Не собирать сейчас" });
  expect(parsed.city).toBe("");
  expect(parsed.address).toBe("");
  expect(parsed.postalCode).toBe("");
  expect(parsed.company).toBe("");
});

it("puts only contacts and the optional message into the online-order comment", () => {
  const parsed = purchaseSchema.parse({ ...v, comment: "Свяжитесь со мной", address: "Не передавать" });
  expect(purchaseComment(parsed)).toBe("Связь: phone\nСвяжитесь со мной");
});
