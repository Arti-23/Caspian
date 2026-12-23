import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authCookieOptions, supabaseConfig } from "./config";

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
