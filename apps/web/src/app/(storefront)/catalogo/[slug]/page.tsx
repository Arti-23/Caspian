import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { supabaseConfig } from "../../../../shared/supabase/config";
import type { PublicVariant } from "../../../../shared/catalog/product-selection";
import { TextLink } from "../../../../shared/ui/text-link";
import { ProductDetails } from "./product-details";

export const dynamic = "force-dynamic";

type Product = {
  id: string; slug: string; name: string; description: string;
  variants: PublicVariant[]; media: { id: string; kind: "image" | "video"; alt_text: string }[];
};

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) notFound();
  const config = supabaseConfig();
  const client = config && createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const result = client ? await client.rpc("catalog_product", { product_slug: slug }) : null;
  if (result && !result.error && !result.data) notFound();
  const product = result?.data as Product | undefined;
  return (
    <main className="mx-auto grid max-w-6xl gap-7 px-6 py-10">
      <TextLink href="/catalogo">Volver al catálogo</TextLink>
      {!product || result?.error ? <p role="status">No pudimos cargar el producto.</p> : (
        <>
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
