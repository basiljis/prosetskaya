import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ admin: vi.fn(), creds: vi.fn(), request: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const chain = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn }; return chain;
} }));
vi.mock("@/lib/backend/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/yookassa.server", () => ({ paymentAdmin: mocks.admin, readPaymentCredentials: mocks.creds, yookassaRequest: mocks.request }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => new Request("https://prosetskaya.ru/test") }));
import { createOrder, manageOrderPayment } from "./shop.functions";
const id = "00000000-0000-4000-8000-000000000001";
function chain(result: unknown) {
  const q = { select: vi.fn(), eq: vi.fn(), in: vi.fn(), insert: vi.fn(), update: vi.fn(), single: vi.fn().mockResolvedValue(result), maybeSingle: vi.fn().mockResolvedValue(result) };
  for (const key of ["select", "eq", "in", "insert", "update"] as const) q[key].mockReturnValue(q);
  return q;
}
const callCreate = createOrder as unknown as (input: { data: unknown; context: unknown }) => Promise<{ ok: boolean; error?: string; paymentUrl?: string }>;
const callManage = manageOrderPayment as unknown as typeof callCreate;
const base = { id, user_id: "buyer", artwork_id: "art", artwork_title: "Картина", amount: 1000, method: "online", status: "awaiting_payment", payment_id: "payment-12345" };
const body = { artworkId: "art", artworkTitle: "Картина", method: "online", name: "Покупатель", phone: "12345", email: "buyer@example.org", company: "", comment: "", returnUrl: "https://prosetskaya.ru/account" };
describe("payment order handlers", () => {
  beforeEach(() => vi.resetAllMocks());
  it("reports inaccessible saved credentials without inserting an order or calling the provider", async () => {
    const orders = chain({ data: { id }, error: null });
    const client = { from: vi.fn((table: string) => table === "orders" ? orders : chain({ data: table === "site_settings" ? { online_payment_enabled: true } : { price: 1000 }, error: null })) };
    mocks.admin.mockResolvedValue({}); mocks.creds.mockRejectedValue(new Error("Не удалось прочитать настройки кассы"));
    expect(await callCreate({ data: body, context: { supabase: client, userId: "buyer" } })).toMatchObject({ ok: false, error: "Не удалось прочитать настройки кассы" });
    expect(orders.insert).not.toHaveBeenCalled(); expect(mocks.request).not.toHaveBeenCalled();
  });
  it("resumes the same pending payment link without a new charge", async () => {
    const own = chain({ data: base, error: null }); const updates = chain({ data: { id }, error: null });
    mocks.admin.mockResolvedValue({ from: () => updates }); mocks.creds.mockResolvedValue({});
    mocks.request.mockResolvedValue({ id: base.payment_id, status: "pending", metadata: { order_id: id }, amount: { currency: "RUB", value: "1000.00" }, confirmation: { confirmation_url: "https://yookassa.ru/checkout" } });
    const result = await callManage({ data: { orderId: id, action: "resume" }, context: { supabase: { from: () => own }, userId: "buyer" } });
    expect(result).toMatchObject({ ok: true, paymentUrl: "https://yookassa.ru/checkout" });
    expect(own.eq).toHaveBeenCalledWith("user_id", "buyer"); expect(mocks.request).toHaveBeenCalledTimes(1); expect(updates.update).not.toHaveBeenCalled();
  });
  it("does not release a pending payment reservation on cancellation", async () => {
    const own = chain({ data: base, error: null }); const updates = chain({ data: { id }, error: null });
    mocks.admin.mockResolvedValue({ from: () => updates }); mocks.creds.mockResolvedValue({});
    mocks.request.mockResolvedValue({ id: base.payment_id, status: "pending", metadata: { order_id: id }, amount: { currency: "RUB", value: "1000.00" } });
    const result = await callManage({ data: { orderId: id, action: "cancel" }, context: { supabase: { from: () => own }, userId: "buyer" } });
    expect(result.ok).toBe(false); expect(result.error).toContain("Бронь останется"); expect(updates.update).not.toHaveBeenCalled();
  });
  it("releases the reservation after verified provider cancellation", async () => {
    const own = chain({ data: base, error: null }); const updates = chain({ data: { id }, error: null });
    mocks.admin.mockResolvedValue({ from: () => updates }); mocks.creds.mockResolvedValue({});
    mocks.request.mockResolvedValue({ id: base.payment_id, status: "canceled", metadata: { order_id: id }, amount: { currency: "RUB", value: "1000.00" } });
    expect(await callManage({ data: { orderId: id, action: "cancel" }, context: { supabase: { from: () => own }, userId: "buyer" } })).toMatchObject({ ok: true });
    expect(updates.update).toHaveBeenCalledWith({ status: "cancelled" }); expect(updates.in).toHaveBeenCalledWith("status", ["new", "confirmed", "awaiting_payment"]);
  });
  it("does not cancel a payment that already succeeded", async () => {
    const own = chain({ data: base, error: null }); const updates = chain({ data: { id }, error: null });
    mocks.admin.mockResolvedValue({ from: () => updates }); mocks.creds.mockResolvedValue({});
    mocks.request.mockResolvedValue({ id: base.payment_id, status: "succeeded", metadata: { order_id: id }, amount: { currency: "RUB", value: "1000.00" } });
    expect(await callManage({ data: { orderId: id, action: "cancel" }, context: { supabase: { from: () => own }, userId: "buyer" } })).toMatchObject({ ok: true });
    expect(updates.update).toHaveBeenCalledWith({ status: "paid" }); expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("refuses another buyer's unavailable order before touching payment settings", async () => {
    const own = chain({ data: null, error: { message: "not found" } });
    expect(await callManage({ data: { orderId: id, action: "cancel" }, context: { supabase: { from: () => own }, userId: "other" } })).toMatchObject({ ok: false });
    expect(own.eq).toHaveBeenCalledWith("user_id", "other"); expect(mocks.admin).not.toHaveBeenCalled();
  });
});
