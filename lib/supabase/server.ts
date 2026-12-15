import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const stateless = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

export function isConfigured() {
  return Boolean(url && publishableKey);
}

/** Public pages must never inherit a staff member's cookies or draft permissions. */
export function createPublicClient() {
  return url && publishableKey ? createSupabaseClient(url, publishableKey, stateless) : null;
}

/** Server ingestion only. Never use this for a dashboard query or mutation. */
export function createIntakeClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  return url && secret ? createSupabaseClient(url, secret, stateless) : null;
}

/** Cookie-bound client. All staff queries are subject to Postgres RLS. */
export async function createClient() {
  if (!url || !publishableKey) return null;
  const store = await cookies();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(changes) {
        try {
          for (const { name, value, options } of changes) {
            store.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            });
          }
        } catch {
          // Server Components see read-only cookies. The admin proxy handles refresh.
        }
      },
    },
  });
}
