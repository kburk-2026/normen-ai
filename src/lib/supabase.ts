import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The browser's Supabase client for shared workspaces. The address and the
 * publishable key are public by design: row-level security decides what
 * each signed-in person can read or change, and signed-out visitors get
 * nothing. Never put the secret key here.
 */
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://blkxbunrafwidyuaheux.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_FjFxLt74V0raLSSdk7SPAA_8n9__OI2";

let client: SupabaseClient | null = null;

/** Created on first use, in the browser only. */
export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(URL_, KEY, {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}
