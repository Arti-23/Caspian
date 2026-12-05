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
    <main className="mx-auto grid max-w-6xl gap-7 px-6 py-10">
      <TextLink href="/catalogo">Volver al catálogo</TextLink>
      {!product ? <p role="status">No pudimos cargar el producto.</p> : (
        <>
          {structured && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structured) }} />}
          <header className="grid gap-3">
            <h1 className="theme-heading text-4xl">{product.name}</h1>
            {product.description && <p className="max-w-prose whitespace-pre-line">{product.description}</p>}
          </header>
          <ProductDetails key={product.id} media={product.media} variants={product.variants}
            productName={product.name} slug={product.slug} />
        </>
      )}
    </main>
  );
}
