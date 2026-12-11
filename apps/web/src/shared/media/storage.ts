import "server-only";

import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "../supabase/config";

export function createMediaService() {
  const config = supabaseConfig();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !secret) return;
  return createClient(config.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createMediaStorage() {
  return createMediaService()?.storage.from("store-media");
}
