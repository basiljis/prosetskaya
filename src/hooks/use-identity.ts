import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/backend/client";
import { db } from "@/lib/extra-db";

/** Signed-in visitor for the header: role and avatar. Null when signed out. */
export function useIdentity() {
  return useQuery({ queryKey: ["identity"], staleTime: 30_000, queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const [admin, profile] = await Promise.all([
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }),
      db.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(),
    ]);
    const p = profile.data as { full_name?: string; avatar_url?: string } | null;
    return { id: user.id, email: user.email ?? "", admin: !!admin.data, name: p?.full_name ?? "", avatar: p?.avatar_url ?? "" };
  } }).data ?? null;
}
