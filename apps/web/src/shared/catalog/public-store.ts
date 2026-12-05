import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { storefrontTheme } from "../../store-config";
import { supabaseConfig } from "../supabase/config";
import { resolveStorefrontTheme } from "../theme/resolve";

export const loadPublicStore = cache(async () => {
  const config = supabaseConfig();
  if (!config) return { theme: storefrontTheme, logoId: null, whatsapp: null, banners: [], bannersUnavailable: true };
  const client = createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [settings, banners] = await Promise.all([
    client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,description,media_id").eq("published", true).order("position").order("id"),
  ]);
  const record = settings.data;
  return {
    theme: record ? resolveStorefrontTheme({ ...record.branding, version: 1, name: record.display_name }) : storefrontTheme,
    logoId: (record?.logo_media_id ?? null) as string | null,
    whatsapp: (record?.whatsapp_number ?? null) as string | null,
    banners: (banners.data ?? []) as { id: string; heading: string; description: string | null; media_id: string }[],
    bannersUnavailable: Boolean(banners.error),
  };
});
