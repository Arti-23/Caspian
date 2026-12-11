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

function publicCatalogClient() {
  const config = supabaseConfig();
  return config && createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function loadPublicCatalog(filters: ReturnType<typeof catalogFilters>) {
  const client = publicCatalogClient();
  if (!client) return { entries: [], categories: [], unavailable: true };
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

type HomeCategory = { slug: string; name: string; image: { id: string; alt_text: string } };

export async function loadHomepageSections() {
  const client = publicCatalogClient();
  if (!client) return { categories: [], products: [], unavailable: true };

  const [categories, products] = await Promise.all([
    client.from("categories").select("slug,name,image:media_assets!categories_home_media_id_fkey!inner(id,alt_text)")
      .eq("published", true).not("home_position", "is", null).order("home_position").order("id"),
    client.rpc("catalog_page", { sort_by: "featured" }),
  ]);
  return {
    categories: (categories.data ?? []) as unknown as HomeCategory[],
    products: (products.data ?? []) as PublicCatalogEntry[],
    unavailable: Boolean(categories.error || products.error),
  };
}
