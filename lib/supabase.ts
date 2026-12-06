import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

export function supabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export type SupabaseBrowserClient = ReturnType<
  typeof createBrowserClient<Record<string, unknown>, string>
>;

export const supabase: SupabaseBrowserClient | null =
  typeof window !== "undefined" && supabaseConfigured()
    ? createBrowserClient<Record<string, unknown>, string>(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export function getSupabaseBrowser(): SupabaseBrowserClient | null {
  return supabase;
}
