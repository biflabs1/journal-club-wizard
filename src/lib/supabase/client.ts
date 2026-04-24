/**
 * Supabase browser client — safe to use in Client Components ("use client").
 * Call createBrowserClient() once per component render; it is memoized internally.
 */
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
