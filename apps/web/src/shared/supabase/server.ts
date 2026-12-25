import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { authCookieOptions, supabaseConfig } from "./config";

export function createSupabaseServiceClient() {
  const config = supabaseConfig();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !secret) return;
  return createClient(config.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createManagementClient(writable = false) {
  const config = supabaseConfig();
  if (!config) return;
  const jar = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (!writable) return;
        for (const { name, value, options } of values) {
          jar.set(name, value, { ...options, ...authCookieOptions });
        }
      },
    },
  });
}
