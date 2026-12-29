import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { loadPublicProduct } from "../../../../shared/catalog/public-catalog";
import { catalogProductPath, privateMetadata, productStructuredData, publicSiteOrigin, serializeStructuredData } from "../../../../shared/catalog/seo";
import { storefrontMediaPath } from "../../../../shared/catalog/storefront-products";
import { ProductDetails } from "./product-details";
import s from "../../_components/storefront.module.css";

export const dynamic = "force-dynamic";

async function loadProduct(slug: string) {
  if (!catalogProductPath(slug)) notFound();
  const product = await loadPublicProduct(slug);
  if (product === null) notFound();
  return product;
}

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return privateMetadata;
  const origin = publicSiteOrigin();
  const path = catalogProductPath(product.id);
  return { title: product.name, description: product.description || undefined,
    alternates: { canonical: origin && path ? new URL(path, origin) : undefined } };
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const product = await loadProduct(slug);
  const origin = publicSiteOrigin();
  const path = product && catalogProductPath(product.id);
  if (product && path && product.id !== slug) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      for (const part of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, part);
    }
    permanentRedirect(path + (params.size ? "?" + params : ""));
  }
  const image = product?.media.find((item) => item.kind === "image");
  const structured = product && origin && path ? productStructuredData(product, new URL(path, origin),
    image ? new URL(storefrontMediaPath(image), origin) : undefined) : null;
  const option = typeof query.opcion === "string" ? query.opcion : undefined;
  return <main className={s.page}>
    <nav aria-label="Migas de pan" className={s.trail}>
      <Link href="/">Inicio</Link><span aria-hidden="true">/</span>
      <Link href="/catalogo">Catálogo</Link><span aria-hidden="true">/</span>
      <span aria-current="page">{product?.name ?? "Producto no disponible"}</span>
    </nav>
    {!product ? <p role="status">No pudimos cargar el producto.</p> : <>
      {structured && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structured) }} />}
      <ProductDetails key={product.id + (option ?? "")} product={product} initialVariantId={option} />
    </>}
  </main>;
}
