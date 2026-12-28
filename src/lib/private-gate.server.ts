import { createClient } from "@supabase/supabase-js";
import { setResponseHeaders } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";
import { BACKEND_PUBLIC_KEY, BACKEND_SERVER_URL, backendFetch } from "./backend/config";
import { guardPrivateRequest, PRIVATE_HEADERS, privateArea, type Verify } from "./private-gate";

/** The token is confirmed by the auth service and the role by the database, never read from the cookie itself. */
export const verifySession: Verify = async (token, area) => {
  const client = createClient<Database>(BACKEND_SERVER_URL, BACKEND_PUBLIC_KEY, {
    global: { fetch: backendFetch(BACKEND_PUBLIC_KEY), headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  if (area !== "admin") return { userId: data.user.id, admin: false };
  const role = await client.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
  return { userId: data.user.id, admin: !role.error && role.data === true };
};

export async function privateGate(request: Request): Promise<Response | null> {
  const blocked = await guardPrivateRequest(request, verifySession);
  if (!blocked && privateArea(new URL(request.url).pathname)) setResponseHeaders(new Headers(PRIVATE_HEADERS));
  return blocked;
}
