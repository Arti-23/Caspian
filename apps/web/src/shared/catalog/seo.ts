import type { PublicVariant } from "./product-selection";

export function publicSiteOrigin(value = process.env.SITE_URL): URL | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) return undefined;
    return url;
  } catch {
    return undefined;
  }
}

export function catalogProductPath(slug: string): string | undefined {
  if (slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) return `/catalogo/${slug}`;
}

export const privateMetadata = { robots: { index: false, follow: false } };

export function productStructuredData(product: {
  name: string; description: string; variants: readonly PublicVariant[];
}, url: URL, image?: URL) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    url: url.href,
    image: image?.href,
    offers: product.variants.map((variant) => ({
      "@type": "Offer",
      name: variant.is_default ? undefined : variant.name,
      price: (variant.price_cents / 100).toFixed(2),
      priceCurrency: "ARS",
      availability: variant.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: url.href,
    })),
  };
}

export const serializeStructuredData = (data: ReturnType<typeof productStructuredData>) =>
  JSON.stringify(data).replaceAll("<", "\\u003c");
