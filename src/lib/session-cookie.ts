/** HTTP-only cookie used only for server page access; every request revalidates it with Auth. */
export const SESSION_COOKIE = "prosetskaya-page-session";

/** Only same-site paths may be used as a return address. */
export function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\x00-\x20]/.test(value)) return undefined;
  // URL normalization must not turn a return path into an external URL.
  try { if (new URL(value, "https://site.invalid").origin !== "https://site.invalid") return undefined; } catch { return undefined; }
  return value;
}

export function readSessionCookie(header: string | null): string | undefined {
  for (const part of (header ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === SESSION_COOKIE) return part.slice(index + 1).trim() || undefined;
  }
  return undefined;
}
