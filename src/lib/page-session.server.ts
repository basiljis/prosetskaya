import { getRequest, setCookie, deleteCookie, setResponseHeaders } from "@tanstack/react-start/server";
import { PRIVATE_HEADERS } from "./private-gate";
import { readSessionCookie, SESSION_COOKIE } from "./session-cookie";
import { verifySession } from "./private-gate.server";

function bearer(request: Request) {
  const header = request.headers.get("authorization");
  return header?.startsWith("Bearer ") ? header.slice(7) : undefined;
}

/** No caller-supplied IDs or roles: Auth confirms the caller and has_role checks the role. */
export async function pageAccess(admin: boolean) {
  setResponseHeaders(new Headers(PRIVATE_HEADERS));
  const request = getRequest();
  const token = bearer(request) ?? readSessionCookie(request.headers.get("cookie"));
  if (!token) return { signedIn: false, admin: false };
  try {
    const user = await verifySession(token, admin ? "admin" : "account");
    return { signedIn: !!user, admin: !!user?.admin };
  } catch { return { signedIn: false, admin: false }; }
}

/** Browser auth still uses its existing session; only a verified bearer is mirrored into an HTTP-only cookie. */
export async function syncPageSession() {
  setResponseHeaders(new Headers(PRIVATE_HEADERS));
  const request = getRequest();
  const secure = new URL(request.url).protocol === "https:";
  const cookie = { httpOnly: true, secure, path: "/", sameSite: secure ? "none" as const : "lax" as const, ...(secure ? { partitioned: true } : {}) };
  const token = bearer(request);
  if (!token) { deleteCookie(SESSION_COOKIE, cookie); return { ok: true }; }
  try {
    if (!(await verifySession(token, "account"))) {
      deleteCookie(SESSION_COOKIE, cookie);
      return { ok: false };
    }
    setCookie(SESSION_COOKIE, token, { ...cookie, maxAge: 3600 });
    return { ok: true };
  } catch {
    deleteCookie(SESSION_COOKIE, cookie);
    return { ok: false };
  }
}
