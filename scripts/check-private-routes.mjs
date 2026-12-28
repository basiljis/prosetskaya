#!/usr/bin/env node
// Live check of the private pages. Usage:
//   BASE_URL=https://prosetskaya.ru node scripts/check-private-routes.mjs
// Optional signed-in checks (test accounts only, passwords stay in your shell):
//   USER_EMAIL=… USER_PASSWORD=… ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/check-private-routes.mjs
const base = (process.env.BASE_URL ?? "http://localhost:8080").replace(/\/$/, "");
const backend = process.env.BACKEND_URL ?? "https://pgssrcadvcwxmvuhfozu.supabase.co";
const key = process.env.BACKEND_PUBLIC_KEY ?? "sb_publishable_5Xt3q4k4_rnribyIVuTVTQ_DWC-GK1m";
const COOKIE = "prosetskaya-page-session";
let failed = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) failed += 1; };
const get = (path, token) => fetch(base + path, { redirect: "manual", headers: token ? { cookie: `${COOKIE}=${token}` } : {} });
async function signIn(email, password) {
  const res = await fetch(`${backend}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: key, "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  if (!res.ok) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return (await res.json()).access_token;
}

for (const path of ["/admin", "/account"]) {
  const res = await get(path);
  const body = await res.text();
  check(`GET ${path} without sign-in`, res.status === 302 && (res.headers.get("location") ?? "").startsWith("/auth?redirect="), `${res.status} ${res.headers.get("location") ?? ""}`);
  check(`GET ${path} without sign-in sends no page`, body.length === 0, `${body.length} bytes`);
  check(`GET ${path} is marked noindex`, (res.headers.get("x-robots-tag") ?? "").includes("noindex"));
}
const forged = await get("/admin", "forged.token.value");
check("GET /admin with a forged session", forged.status === 302, String(forged.status));

const { USER_EMAIL, USER_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (USER_EMAIL && USER_PASSWORD) {
  const token = await signIn(USER_EMAIL, USER_PASSWORD);
  const account = await get("/account?tab=orders", token);
  check("GET /account as a signed-in user", account.status === 200 && (account.headers.get("x-robots-tag") ?? "").includes("noindex"), String(account.status));
  const admin = await get("/admin", token);
  check("GET /admin as a non-administrator", admin.status === 403, String(admin.status));
} else console.log("SKIP  signed-in user checks (set USER_EMAIL and USER_PASSWORD)");
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  const admin = await get("/admin", await signIn(ADMIN_EMAIL, ADMIN_PASSWORD));
  check("GET /admin as an administrator", admin.status === 200 && (admin.headers.get("x-robots-tag") ?? "").includes("noindex"), String(admin.status));
} else console.log("SKIP  administrator check (set ADMIN_EMAIL and ADMIN_PASSWORD)");

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const bad = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((p) => /^\/(admin|account|auth|login|reset-password|api|_serverFn|lovable)(\/|$)/i.test(p));
check("sitemap.xml lists no private addresses", sitemap.includes("<loc>") && bad.length === 0, bad.join(", "));
process.exit(failed ? 1 : 0);
