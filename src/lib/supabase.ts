/**
 * The Supabase client. When the two env vars are missing (local dev without a backend, tests),
 * `supabase` is null and the shop falls back to the bundled catalogue and the admin to sample data.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { persistSession: true, storageKey: 'morise-auth' } }) : null;
export const hasBackend = supabase !== null;

/** Turns a Supabase error into a plain Error with a readable message. */
export const must = <T,>(r: { data: T; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};
