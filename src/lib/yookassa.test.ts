import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readPaymentCredentials } from "./yookassa.server";
function client(data: unknown, error: unknown = null) {
  const q = { select: vi.fn(), eq: vi.fn(), single: vi.fn().mockResolvedValue({ data, error }) }; q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  return { from: () => q } as unknown as SupabaseClient;
}
describe("saved YooKassa credentials", () => {
  it("distinguishes unreadable settings from empty credentials", async () => {
    await expect(readPaymentCredentials(client(null, { message: "denied" }))).rejects.toThrow("прочитать настройки");
    await expect(readPaymentCredentials(client({ yookassa_shop_id: "", yookassa_secret_key: "" }))).rejects.toThrow("не заполнены");
  });
  it("uses configured credentials after trimming whitespace", async () => {
    expect(await readPaymentCredentials(client({ yookassa_shop_id: " shop ", yookassa_secret_key: " test-fixture-not-a-credential " }))).toEqual({ shop: "shop", key: "test-fixture-not-a-credential" });
  });
});
