import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ create: vi.fn(), user: vi.fn(), rpc: vi.fn(), headers: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: m.create }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeaders: m.headers }));
import { verifySession, privateGate } from "./private-gate.server";
import { SESSION_COOKIE } from "./session-cookie";
import { BACKEND_PUBLIC_KEY } from "./backend/config";

describe("private page gate uses confirmed Auth and database roles", () => {
  beforeEach(() => { vi.resetAllMocks(); m.create.mockReturnValue({ auth: { getUser: m.user }, rpc: m.rpc }); });
  it("never queries a role for a forged token", async () => {
    m.user.mockResolvedValue({ data: { user: null }, error: new Error("invalid token") });
    expect(await verifySession("forged", "admin")).toBeNull();
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.create).toHaveBeenCalledWith(expect.any(String), BACKEND_PUBLIC_KEY, expect.objectContaining({ auth: { persistSession: false, autoRefreshToken: false } }));
  });
  it("checks the actual authenticated user ID, ignoring admin-looking user metadata", async () => {
    m.user.mockResolvedValue({ data: { user: { id: "real-user", user_metadata: { role: "admin" } } }, error: null });
    m.rpc.mockResolvedValue({ data: false, error: null });
    expect(await verifySession("signed-user", "admin")).toEqual({ userId: "real-user", admin: false });
    expect(m.user).toHaveBeenCalledWith("signed-user");
    expect(m.rpc).toHaveBeenCalledWith("has_role", { _user_id: "real-user", _role: "admin" });
  });
  it("lets a database-confirmed admin through and marks the document private", async () => {
    m.user.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    m.rpc.mockResolvedValue({ data: true, error: null });
    const res = await privateGate(new Request("https://prosetskaya.ru/admin", { headers: { cookie: `${SESSION_COOKIE}=signed-admin` } }));
    expect(res).toBeNull();
    expect(m.headers).toHaveBeenCalledWith(expect.any(Headers));
    const headers = m.headers.mock.calls[0]?.[0] as Headers;
    expect(headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(headers.get("cache-control")).toContain("no-store");
  });
  it("denies admin access when the role query fails", async () => {
    m.user.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    m.rpc.mockResolvedValue({ data: true, error: new Error("database down") });
    expect((await privateGate(new Request("https://prosetskaya.ru/admin", { headers: { cookie: `${SESSION_COOKIE}=signed-admin` } })))?.status).toBe(403);
  });
  it("allows an authenticated account without requiring an admin role", async () => {
    m.user.mockResolvedValue({ data: { user: { id: "buyer" } }, error: null });
    expect(await verifySession("signed-buyer", "account")).toEqual({ userId: "buyer", admin: false });
    expect(m.rpc).not.toHaveBeenCalled();
  });
});
