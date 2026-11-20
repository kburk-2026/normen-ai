/**
 * The shared-workspace database's address and publishable key. Both are
 * public by design: row-level security decides what each signed-in person
 * can read or change. The secret key is never here; it lives only in
 * .env.local and Vercel's settings, for the invite route.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://blkxbunrafwidyuaheux.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_FjFxLt74V0raLSSdk7SPAA_8n9__OI2";
