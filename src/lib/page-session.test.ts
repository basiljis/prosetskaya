import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ verify: vi.fn(), request: vi.fn(), setCookie: vi.fn(), deleteCookie: vi.fn(), headers: vi.fn() }));
vi.mock("./private-gate.server", () => ({ verifySession: mocks.verify }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: mocks.request, setCookie: mocks.setCookie, deleteCookie: mocks.deleteCookie, setResponseHeaders: mocks.headers }));
import { pageAccess, syncPageSession } from "./page-session.server";
import { SESSION_COOKIE } from "./session-cookie";

describe("verified HTTP-only page session", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.request.mockReturnValue(new Request("https://prosetskaya.ru/test", { headers: { authorization: "Bearer test-session" } })); });
  it("sets an HTTP-only secure partitioned cookie only for a verified bearer", async () => {
    mocks.verify.mockResolvedValue({ userId: "buyer", admin: false });
    expect(await syncPageSession()).toEqual({ ok: true });
    expect(mocks.verify).toHaveBeenCalledWith("test-session", "account");
    expect(mocks.setCookie).toHaveBeenCalledWith(SESSION_COOKIE, "test-session", expect.objectContaining({ httpOnly: true, secure: true, partitioned: true, sameSite: "none", path: "/" }));
  });
  it("clears the cookie on sign-out", async () => {
    mocks.request.mockReturnValue(new Request("https://prosetskaya.ru/test"));
    expect(await syncPageSession()).toEqual({ ok: true });
    expect(mocks.setCookie).not.toHaveBeenCalled();
    expect(mocks.deleteCookie).toHaveBeenCalledWith(SESSION_COOKIE, expect.objectContaining({ httpOnly: true, partitioned: true }));
  });
  it("never sets a cookie for invalid or unverifiable tokens", async () => {
    mocks.verify.mockResolvedValue(null);
    expect(await syncPageSession()).toEqual({ ok: false });
    mocks.verify.mockRejectedValue(new Error("auth unavailable"));
    expect(await syncPageSession()).toEqual({ ok: false });
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });
  it("uses the confirmed user's role for client navigation, not caller-supplied role data", async () => {
    mocks.verify.mockResolvedValue({ userId: "buyer", admin: false });
    expect(await pageAccess(true)).toEqual({ signedIn: true, admin: false });
    expect(mocks.verify).toHaveBeenCalledWith("test-session", "admin");
    mocks.verify.mockResolvedValue({ userId: "owner", admin: true });
    expect(await pageAccess(true)).toEqual({ signedIn: true, admin: true });
  });
  it("uses the cookie only when no bearer is sent and fails closed", async () => {
    mocks.request.mockReturnValue(new Request("https://prosetskaya.ru/test", { headers: { cookie: `${SESSION_COOKIE}=cookie-token` } }));
    mocks.verify.mockResolvedValue({ userId: "buyer", admin: false });
    expect(await pageAccess(false)).toEqual({ signedIn: true, admin: false });
    expect(mocks.verify).toHaveBeenCalledWith("cookie-token", "account");
    mocks.verify.mockRejectedValue(new Error("expired"));
    expect(await pageAccess(false)).toEqual({ signedIn: false, admin: false });
  });
});
