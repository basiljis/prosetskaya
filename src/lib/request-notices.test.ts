import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
const notify = vi.hoisted(() => vi.fn());
vi.mock("./smtp.server", () => ({ notifyOwner: notify }));
import { purchaseSchema } from "./purchase";
import { submitContact, submitPurchase } from "./request-notices.server";
const contact = { name: "Посетитель", contact: "+7 900 0000000", message: "Обсудить работу", topic: "Спецпроект: Роспись стен" };
const purchase = { artworkId: "art", name: "Покупатель", phone: "+7 900 0000000", email: "buyer@example.org", company: "", contactMethod: "phone" as const, messenger: "", city: "Москва", address: "", postalCode: "", comment: "", consent: true as const };
describe("request notifications", () => {
  beforeEach(() => { vi.resetAllMocks(); notify.mockResolvedValue(true); });
  it("saves the special project before sending one owner notification", async () => {
    const rpc = vi.fn().mockImplementation(async () => { expect(notify).not.toHaveBeenCalled(); return { data: "event-id", error: null }; });
    expect(await submitContact(contact, { rpc } as unknown as SupabaseClient)).toEqual({ ok: true, emailed: true });
    expect(rpc).toHaveBeenCalledWith("submit_contact", expect.objectContaining({ _topic: contact.topic }));
    expect(notify).toHaveBeenCalledTimes(1); expect(notify).toHaveBeenCalledWith(expect.stringContaining("спецпроект"), expect.stringContaining(contact.message), "event-id");
  });
  it("never sends an email if saving the message failed", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: {} });
    await expect(submitContact(contact, { rpc } as unknown as SupabaseClient)).rejects.toThrow("сохранить");
    expect(notify).not.toHaveBeenCalled();
  });
  it("keeps a saved request successful when SMTP fails and does not resubmit", async () => {
    notify.mockResolvedValue(false);
    const rpc = vi.fn().mockResolvedValue({ data: "event-id", error: null });
    expect(await submitContact(contact, { rpc } as unknown as SupabaseClient)).toEqual({ ok: true, emailed: false });
    expect(rpc).toHaveBeenCalledTimes(1); expect(notify).toHaveBeenCalledTimes(1);
  });
  it("notifies about purchases only after saving, using the real artwork title", async () => {
    const q = { select: vi.fn(), eq: vi.fn(), single: vi.fn().mockResolvedValue({ data: { title_ru: "Картина из каталога" }, error: null }) };
    q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
    const rpc = vi.fn().mockResolvedValue({ data: "purchase-id", error: null });
    expect(await submitPurchase(purchase, { from: () => q, rpc } as unknown as SupabaseClient)).toEqual({ ok: true, emailed: true });
    expect(notify).toHaveBeenCalledWith(expect.stringContaining("покупку"), expect.stringContaining("Картина из каталога"), "purchase-id");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("sends only contact fields to the invoice RPC for a new request", async () => {
    const q = { select: vi.fn(), eq: vi.fn(), single: vi.fn().mockResolvedValue({ data: { title_ru: "Картина" }, error: null }) };
    q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
    const rpc = vi.fn().mockResolvedValue({ data: "new-contact-request", error: null });
    const data = purchaseSchema.parse({ ...purchase, city: "Не передавать", address: "Не передавать", company: "Не передавать" });
    await submitPurchase(data, { from: () => q, rpc } as unknown as SupabaseClient);
    expect(rpc).toHaveBeenCalledWith("submit_purchase_request", expect.objectContaining({ _name: "Покупатель", _phone: purchase.phone, _email: purchase.email, _city: "", _address: "", _postal_code: "", _company: "" }));
  });

});