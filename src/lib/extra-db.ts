import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/backend/client";

/** Tables added after the generated database types (profiles, saved_interiors, contact_messages, news.link_url). */
export const db = supabase as unknown as SupabaseClient;

export type Profile = { id: string; full_name: string; phone: string; city: string; postal_code: string; address: string; avatar_url: string };
export type SavedInterior = { id: string; title: string; photo_path: string; reference_cm: number; ax: number; ay: number; bx: number; by: number; created_at: string };
export type ContactMessage = { id: string; created_at: string; name: string; contact: string; topic: string; message: string; is_read: boolean };
export const EMPTY_PROFILE = { full_name: "", phone: "", city: "", postal_code: "", address: "", avatar_url: "" };
