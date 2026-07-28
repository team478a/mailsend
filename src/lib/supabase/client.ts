"use client";
import { createBrowserClient } from "@supabase/ssr";
import { getClientEnv } from "@/lib/env/client";
import type { Database } from "@/lib/supabase/database.types";

/** Supabase client for Client Components. */
export function createClient() {
  const env = getClientEnv();
  return createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
