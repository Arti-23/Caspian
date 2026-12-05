import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { catalogProductPath, publicSiteOrigin } from "../shared/catalog/seo";
import { supabaseConfig } from "../shared/supabase/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicSiteOrigin();
  if (!origin) return [];

  const entries = ["/", "/catalogo"].map((path) => ({ url: new URL(path, origin).href }));
  const config = supabaseConfig();
  if (!config) return entries;

  const client = createClient(config.url, config.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const batchSize = 500;
  const sitemapLimit = 50_000;
  let after = "";
  while (entries.length < sitemapLimit) {
    const { data, error } = await client.from("products").select("slug").eq("published", true)
      .gt("slug", after).order("slug").limit(batchSize);
    if (error) throw new Error("No se pudo generar el sitemap del catálogo", { cause: error });
    for (const { slug } of data) {
      const path = catalogProductPath(slug);
      if (path) entries.push({ url: new URL(path, origin).href });
    }
    if (data.length < batchSize) break;
    after = data[data.length - 1].slug;
  }
  return entries.slice(0, sitemapLimit);
}
