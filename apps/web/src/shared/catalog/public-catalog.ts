import "server-only";

import { createClient } from "@supabase/supabase-js";
import { uuidPattern } from "./management-form";
import { cache } from "react";
import { supabaseConfig } from "../supabase/config";
import type { catalogFilters } from "./public-filters";
import type { StorefrontMedia, StorefrontProduct } from "./storefront-products";

type PublicCatalogEntry = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price_cents: number;
  image_id: string | null;
  image_alt: string | null;
};

function publicCatalogClient() {
  const config = supabaseConfig();
  return config && createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const loadPublicProduct = cache(async (identifier: string) => {
  const client = publicCatalogClient();
  if (!client) {
    if (process.env.NODE_ENV !== "development") return undefined;
    const { sampleProducts } = await import("./storefront-sample");
    return sampleProducts.find((product) => product.id === identifier || product.slug === identifier) ?? null;
  }
  let slug = identifier;
  if (uuidPattern.test(identifier)) {
    const lookup = await client.from("products").select("slug").eq("id", identifier).eq("published", true).maybeSingle();
    if (lookup.error) return undefined;
    slug = lookup.data?.slug ?? identifier;
  }
  const { data, error } = await client.rpc("catalog_product", { product_slug: slug });
  return error ? undefined : data as StorefrontProduct | null;
});

export type CatalogItem = StorefrontProduct & { listedPrice?: number };

async function collectionItems(entries: PublicCatalogEntry[]) {
  const products = await Promise.all(entries.map(async (entry): Promise<CatalogItem | null> => {
    const product = await loadPublicProduct(entry.slug);
    if (product !== undefined) return product;
    return {
      id: entry.id, slug: entry.slug, name: entry.name, description: entry.description, variants: [],
      listedPrice: entry.price_cents,
      media: entry.image_id ? [{ id: entry.image_id, kind: "image", alt_text: entry.image_alt ?? "" }] : [],
    };
  }));
  return products.filter((product) => product !== null);
}

export async function loadPublicCatalog(filters: ReturnType<typeof catalogFilters>) {
  const client = publicCatalogClient();
  if (!client) {
    if (process.env.NODE_ENV !== "development") return { entries: [], categories: [], unavailable: true, hasMore: false };
    const { filterSampleProducts, sampleCategories } = await import("./storefront-sample");
    const result = filterSampleProducts(filters);
    return { entries: result.slice(0, 24) as CatalogItem[], categories: sampleCategories, unavailable: false, hasMore: result.length > 24 };
  }
  const [products, categories] = await Promise.all([
    client.rpc("catalog_page", {
      search_text: filters.query, category_slug: filters.category,
      sort_by: filters.order, page_number: filters.page,
    }),
    client.from("categories").select("slug,name").eq("published", true).order("name"),
  ]);
  const entries = (products.data ?? []) as PublicCatalogEntry[];
  return {
    entries: await collectionItems(entries.slice(0, 24)),
    hasMore: entries.length > 24,
    categories: (categories.data ?? []) as { slug: string; name: string }[],
    unavailable: Boolean(products.error || categories.error),
  };
}

type HomeCategory = { slug: string; name: string; image: Pick<StorefrontMedia, "id" | "alt_text" | "src"> };

export async function loadHomepageSections() {
  const client = publicCatalogClient();
  if (!client) {
    if (process.env.NODE_ENV !== "development") return { categories: [], products: [], unavailable: true };
    const { sampleCategories, sampleProducts } = await import("./storefront-sample");
    return {
      categories: sampleCategories.map((category): HomeCategory => ({ ...category, image: { ...category.image, id: category.slug } })),
      products: sampleProducts.slice(0, 3),
      unavailable: false,
    };
  }

  const [categories, products] = await Promise.all([
    client.from("categories").select("slug,name,image:media_assets!categories_home_media_id_fkey!inner(id,alt_text)")
      .eq("published", true).not("home_position", "is", null).order("home_position").order("id"),
    client.rpc("catalog_page", { sort_by: "featured" }),
  ]);
  return {
    categories: (categories.data ?? []) as unknown as HomeCategory[],
    products: await collectionItems((products.data ?? []) as PublicCatalogEntry[]),
    unavailable: Boolean(categories.error || products.error),
  };
}
