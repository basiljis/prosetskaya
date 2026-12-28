import { readSessionCookie } from "./session-cookie";

export type PrivateArea = "admin" | "account";
export type Verified = { userId: string; admin: boolean } | null;
export type Verify = (token: string, area: PrivateArea) => Promise<Verified>;

/** Headers for every answer of a private page: never indexed, never cached by shared caches. */
export const PRIVATE_HEADERS = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "private, no-store", Vary: "Cookie" } as const;

export function privateArea(pathname: string): PrivateArea | null {
  let decoded = pathname;
  try { decoded = decodeURIComponent(pathname); } catch { /* An invalid path still cannot match a private page. */ }
  const path = decoded.replace(/\/{2,}/g, "/").replace(/\/+$/, "").toLowerCase();
  if (path === "/admin" || path.startsWith("/admin/")) return "admin";
  if (path === "/account" || path.startsWith("/account/")) return "account";
  return null;
}

function forbiddenPage() {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Нет доступа</title><style>body{font:15px/1.6 system-ui,sans-serif;background:#f1f0ee;color:#151413;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}main{max-width:26rem;text-align:center}h1{font-size:1.4rem;margin:0 0 .5rem}p{color:#5b5855;margin:0 0 1.5rem}a{display:inline-block;padding:.6rem 1.2rem;border:1px solid #151413;color:#151413;text-decoration:none;border-radius:999px}</style></head><body><main><h1>Нет доступа</h1><p>Управление галереей доступно только администратору.</p><a href="/account">Мой кабинет</a></main></body></html>`;
}

/**
 * Decides a document request for a private page before anything is rendered.
 * Returns null to let the page through; fails closed when the session cannot be confirmed.
 */
export async function guardPrivateRequest(request: Request, verify: Verify): Promise<Response | null> {
  const url = new URL(request.url);
  const area = privateArea(url.pathname);
  if (!area) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { ...PRIVATE_HEADERS, Allow: "GET, HEAD" } });
  const token = readSessionCookie(request.headers.get("cookie"));
  let user: Verified = null;
  if (token) { try { user = await verify(token, area); } catch { user = null; } }
  if (!user) {
    const back = encodeURIComponent(url.pathname + url.search);
    return new Response(null, { status: 302, headers: { ...PRIVATE_HEADERS, Location: `/auth?redirect=${back}` } });
  }
  if (area === "admin" && !user.admin) {
    return new Response(request.method === "HEAD" ? null : forbiddenPage(), { status: 403, headers: { ...PRIVATE_HEADERS, "Content-Type": "text/html; charset=utf-8" } });
  }
  return null;
}
