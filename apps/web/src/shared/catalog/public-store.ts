import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { storefrontTheme } from "../../store-config";
import { supabaseConfig } from "../supabase/config";
import { resolveStorefrontTheme } from "../theme/resolve";
import { defaultHeroCopy, legacyHeroCopy, parseHeroCopy } from "./hero-copy";
import { defaultHomepageTitles } from "./homepage-titles";

export const loadPublicStore = cache(async () => {
  const config = supabaseConfig();
  if (!config) return { theme: storefrontTheme, logoId: null, whatsapp: null, banners: [], bannersUnavailable: true,
    heroCopy: defaultHeroCopy, homepageTitles: defaultHomepageTitles, homepageTitlesUnavailable: true };
  const client = createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [current, banners] = await Promise.all([
    client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding,home_categories_title,home_featured_title,home_hero_copy")
      .eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,description,media_id").eq("published", true).order("position").order("id"),
  ]);
  const settings = current.error?.code === "42703"
    ? await client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding,home_categories_title,home_featured_title").eq("id", true).maybeSingle()
    : current;
  const record = settings.error?.code === "42703"
    ? (await client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle()).data
    : settings.data;
  return {
    theme: record ? resolveStorefrontTheme({ ...record.branding, version: 1, name: record.display_name }) : storefrontTheme,
    logoId: (record?.logo_media_id ?? null) as string | null,
    whatsapp: (record?.whatsapp_number ?? null) as string | null,
    banners: (banners.data ?? []) as { id: string; heading: string; description: string | null; media_id: string }[],
    bannersUnavailable: Boolean(banners.error),
    heroCopy: parseHeroCopy(current.data?.home_hero_copy) ??
      (current.error ? legacyHeroCopy(banners.data?.[0]) : defaultHeroCopy),
    homepageTitles: {
      categories: settings.data?.home_categories_title ?? defaultHomepageTitles.categories,
      featured: settings.data?.home_featured_title ?? defaultHomepageTitles.featured,
    },
    homepageTitlesUnavailable: Boolean(settings.error),
  };
});
