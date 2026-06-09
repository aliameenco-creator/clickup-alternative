/**
 * Single source of truth for Supabase connection config.
 *
 * The app is built to run before a Supabase project is connected: when the
 * env vars are missing, the data layer falls back to typed seed data so every
 * screen still renders the approved design. Once you fill in `.env.local`
 * (see SETUP.md) the same code reads live data.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}
