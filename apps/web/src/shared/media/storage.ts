import "server-only";

import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "../supabase/config";

export function createMediaStorage() {
  const config = supabaseConfig();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !secret) return;
  return createClient(config.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from("store-media");
}
