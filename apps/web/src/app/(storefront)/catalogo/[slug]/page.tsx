import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { cache } from "react";
import { supabaseConfig } from "../../../../shared/supabase/config";
import type { PublicVariant } from "../../../../shared/catalog/product-selection";
import { catalogProductPath, privateMetadata, productStructuredData, publicSiteOrigin, serializeStructuredData } from "../../../../shared/catalog/seo";
import { TextLink } from "../../../../shared/ui/text-link";
import { ProductDetails } from "./product-details";

export const dynamic = "force-dynamic";

type Product = {
  id: string; slug: string; name: string; description: string;
  variants: PublicVariant[]; media: { id: string; kind: "image" | "video"; alt_text: string }[];
};

const loadProduct = cache(async (slug: string) => {
  if (!catalogProductPath(slug)) notFound();
  const config = supabaseConfig();
  const client = config && createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const result = client ? await client.rpc("catalog_product", { product_slug: slug }) : null;
  if (result && !result.error && !result.data) notFound();
  return result?.error ? null : result?.data as Product | null | undefined;
});

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return privateMetadata;
  const origin = publicSiteOrigin();
  const path = catalogProductPath(product.slug);
  return {
    title: product.name,
    description: product.description || undefined,
    alternates: { canonical: origin && path ? new URL(path, origin) : undefined },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  const origin = publicSiteOrigin();
  const path = product && catalogProductPath(product.slug);
  const imageId = product?.media.find((item) => item.kind === "image")?.id;
  const structured = product && origin && path ? productStructuredData(product, new URL(path, origin),
    imageId ? new URL(`/media/${imageId}`, origin) : undefined) : null;
  return (
    <main className="mx-auto grid max-w-7xl gap-5 px-4 pt-6 sm:gap-7 sm:px-8 sm:pt-9">
      <TextLink href="/catalogo" className="w-fit text-sm">← Volver al catálogo</TextLink>
      {!product ? <p role="status">No pudimos cargar el producto.</p> : (
        <>
          {structured && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structured) }} />}
          <ProductDetails key={product.id} media={product.media} variants={product.variants}
            productName={product.name} description={product.description} slug={product.slug} />
        </>
      )}
    </main>
  );
}
