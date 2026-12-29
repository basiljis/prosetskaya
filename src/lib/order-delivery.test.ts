import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canAddOrderDelivery, orderDeliverySchema } from "./order-delivery";
import { saveOrderDelivery } from "./order-delivery.server";

const input = { orderId: "00000000-0000-4000-8000-000000000001", city: "Москва", address: "Адрес покупателя", postalCode: "123456", company: "" };
function client(status: string | null, rpcError: { code: string } | null = null) {
  const q = { select: vi.fn(), eq: vi.fn(), single: vi.fn().mockResolvedValue({ data: status ? { id: input.orderId, status } : null, error: status ? null : new Error("no own order") }) };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  const rpc = vi.fn().mockResolvedValue({ data: null, error: rpcError });
  return { db: { from: () => q, rpc } as unknown as SupabaseClient, q, rpc };
}
describe("delivery only after purchase confirmation", () => {
  it("opens delivery for explicit confirmation and paid orders, not new or pending orders", () => {
    expect(canAddOrderDelivery("confirmed")).toBe(true);
    expect(canAddOrderDelivery("paid")).toBe(true);
    for (const status of ["new", "awaiting_payment", "cancelled", "completed", "unknown"]) expect(canAddOrderDelivery(status)).toBe(false);
  });
  it("requires a city and an address, with a short optional postal code", () => {
    expect(orderDeliverySchema.safeParse(input).success).toBe(true);
    expect(orderDeliverySchema.safeParse({ ...input, address: " " }).success).toBe(false);
    expect(orderDeliverySchema.safeParse({ ...input, city: "" }).success).toBe(false);
    expect(orderDeliverySchema.safeParse({ ...input, postalCode: "x".repeat(21) }).success).toBe(false);
  });
  it("never writes if the order belongs to someone else or is unavailable", async () => {
    const c = client(null);
    expect(await saveOrderDelivery(c.db, "signed-in-buyer", input)).toMatchObject({ ok: false });
    expect(c.q.eq).toHaveBeenCalledWith("user_id", "signed-in-buyer");
    expect(c.rpc).not.toHaveBeenCalled();
  });
  it("does not write delivery before confirmation or after cancellation", async () => {
    for (const status of ["new", "awaiting_payment", "cancelled"]) {
      const c = client(status);
      expect(await saveOrderDelivery(c.db, "buyer", input)).toMatchObject({ ok: false });
      expect(c.rpc).not.toHaveBeenCalled();
    }
  });
  it("writes only through the owner-and-status-scoped RPC", async () => {
    for (const status of ["confirmed", "paid"]) {
      const c = client(status);
      expect(await saveOrderDelivery(c.db, "buyer", input)).toEqual({ ok: true });
      expect(c.rpc).toHaveBeenCalledWith("set_order_delivery", { _order_id: input.orderId, _city: input.city, _address: input.address, _postal_code: input.postalCode, _company: "" });
    }
  });
  it("never reports success for a failed update or a missing RPC", async () => {
    const c = client("confirmed", { code: "42501" });
    expect(await saveOrderDelivery(c.db, "buyer", input)).toMatchObject({ ok: false });
    const absent = client("confirmed", { code: "PGRST202" });
    expect(await saveOrderDelivery(absent.db, "buyer", input)).toMatchObject({ ok: false, error: expect.stringContaining("SQL 10_order_delivery") });
  });
});
