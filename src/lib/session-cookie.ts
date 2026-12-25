/** Mirrors the browser session for the server gate of private pages; data access is still decided by RLS. */
export const SESSION_COOKIE = "prosetskaya-session";

type SessionLike = { access_token: string; expires_at?: number | undefined } | null;

/** Only same-site paths may be used as a return address. */
export function safeRedirect(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : undefined;
}

export function readSessionCookie(header: string | null): string | undefined {
  for (const part of (header ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === SESSION_COOKIE) return part.slice(index + 1).trim() || undefined;
  }
  return undefined;
}

export function sessionCookieValue(session: SessionLike, opts: { secure: boolean; embedded: boolean; now?: number }): string {
  const scope = opts.embedded ? "SameSite=None; Secure; Partitioned" : `SameSite=Lax${opts.secure ? "; Secure" : ""}`;
  if (!session) return `${SESSION_COOKIE}=; Path=/; Max-Age=0; ${scope}`;
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  const life = Math.max(60, (session.expires_at ?? now + 3600) - now);
  return `${SESSION_COOKIE}=${session.access_token}; Path=/; Max-Age=${life}; ${scope}`;
}

/** Browser only: call on every auth event so the server sees the same session as the page. */
export function writeSessionCookie(session: SessionLike) {
  if (typeof document === "undefined") return;
  let embedded = false;
  try { embedded = window.self !== window.top; } catch { embedded = true; }
  document.cookie = sessionCookieValue(session, { secure: window.location.protocol === "https:", embedded });
}
