import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { guardPrivateRequest, privateArea, type Verify } from "./private-gate";
import { readSessionCookie, safeRedirect, SESSION_COOKIE } from "./session-cookie";

const verify: Verify = async (token) => token === "admin-token" ? { userId: "a", admin: true } : token === "user-token" ? { userId: "u", admin: false } : null;
const get = (path: string, token?: string) => guardPrivateRequest(new Request(`https://prosetskaya.ru${path}`, token ? { headers: { cookie: `theme=dark; ${SESSION_COOKIE}=${token}` } } : {}), verify);

describe("server gate of private pages", () => {
  it("GET /admin without a session redirects to sign-in and sends no page", async () => {
    const res = await get("/admin?tab=orders");
    expect(res?.status).toBe(302);
    expect(res?.headers.get("location")).toBe("/auth?redirect=%2Fadmin%3Ftab%3Dorders");
    expect(res?.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(res?.headers.get("cache-control")).toContain("no-store");
    expect(await res?.text()).toBe("");
  });
  it("GET /account without a session redirects to sign-in", async () => {
    const res = await get("/account");
    expect(res?.status).toBe(302);
    expect(res?.headers.get("location")).toBe("/auth?redirect=%2Faccount");
  });
  it("GET /admin with an administrator session is let through", async () => {
    expect(await get("/admin", "admin-token")).toBeNull();
  });
  it("GET /account with a user session is let through", async () => {
    expect(await get("/account", "user-token")).toBeNull();
  });
  it("GET /admin with a non-administrator session answers 403 without admin content", async () => {
    const res = await get("/admin", "user-token");
    expect(res?.status).toBe(403);
    expect(await res?.text()).not.toMatch(/ЮKassa|Заказы|supabase/i);
  });
  it("treats a forged, expired or unverifiable session as signed out", async () => {
    expect((await get("/admin", "forged"))?.status).toBe(302);
    const failing: Verify = vi.fn().mockRejectedValue(new Error("auth service down"));
    const res = await guardPrivateRequest(new Request("https://prosetskaya.ru/account", { headers: { cookie: `${SESSION_COOKIE}=user-token` } }), failing);
    expect(res?.status).toBe(302);
  });
  it("does not allow private page POST or return an HTTP body for HEAD", async () => {
    const res = await guardPrivateRequest(new Request("https://prosetskaya.ru/admin", { method: "POST" }), verify);
    expect(res?.status).toBe(405);
    expect(await res?.text()).toBe("");
    const head = await guardPrivateRequest(new Request("https://prosetskaya.ru/admin", { method: "HEAD", headers: { cookie: `${SESSION_COOKIE}=user-token` } }), verify);
    expect(head?.status).toBe(403);
    expect(await head?.text()).toBe("");
  });
  it("covers nested and differently written private paths and leaves public pages alone", async () => {
    expect(privateArea("/admin/")).toBe("admin");
    expect(privateArea("/%61dmin")).toBe("admin");
    expect(privateArea("//admin")).toBe("admin");
    expect(privateArea("/Admin/orders")).toBe("admin");
    expect(privateArea("/account/x")).toBe("account");
    expect(privateArea("/administrator")).toBeNull();
    expect(await get("/")).toBeNull();
    expect(await get("/projects/murals")).toBeNull();
  });
});

describe("session cookie", () => {
  it("reads only the page-session cookie", () => {
    expect(readSessionCookie(`theme=dark; ${SESSION_COOKIE}=a.b.c`)).toBe("a.b.c");
    expect(readSessionCookie("theme=dark")).toBeUndefined();
  });
  it("accepts only same-site return addresses", () => {
    expect(safeRedirect("/admin?tab=orders")).toBe("/admin?tab=orders");
    for (const bad of ["//evil.example", "https://evil.example", "/\\evil.example", "/\t/evil.example", 5]) expect(safeRedirect(bad)).toBeUndefined();
  });
});

describe("sitemap.xml", () => {
  it("lists no private, sign-in, API or internal addresses", () => {
    const locs = [...readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] ?? "").pathname);
    expect(locs.length).toBeGreaterThan(0);
    for (const path of locs) expect(path).not.toMatch(/^\/(admin|account|auth|login|reset-password|api|_serverFn|_build|lovable|not-found)(\/|$)/i);
  });
});
