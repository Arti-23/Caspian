import "server-only";

import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "../supabase/config";
import type { catalogFilters } from "./public-filters";

export type PublicCatalogEntry = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price_cents: number;
  available: boolean;
  image_id: string | null;
  image_alt: string | null;
};

export async function loadPublicCatalog(filters: ReturnType<typeof catalogFilters>) {
  const config = supabaseConfig();
  if (!config) return { entries: [], categories: [], unavailable: true };

  const client = createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [products, categories] = await Promise.all([
    client.rpc("catalog_page", {
      search_text: filters.query, category_slug: filters.category, only_available: filters.available,
      sort_by: filters.order, page_number: filters.page,
    }),
    client.from("categories").select("slug,name").eq("published", true).order("name"),
  ]);
  return {
    entries: (products.data ?? []) as PublicCatalogEntry[],
    categories: (categories.data ?? []) as { slug: string; name: string }[],
    unavailable: Boolean(products.error || categories.error),
  };
}
