export type PublicVariant = {
  id: string;
  name: string;
  is_default: boolean;
  attributes: Record<string, unknown>;
  price_cents: number;
  previewPricePending?: boolean;
  original_price_cents: number;
  available: boolean;
  photo_id?: string | null;
};

export function selectedProductVariant(variants: readonly PublicVariant[], selectedId?: string) {
  const selected = variants.find((variant) => variant.id === selectedId);
  if (selected) return selected;

  let cheapest: PublicVariant | undefined;
  for (const variant of variants) {
    if (!cheapest || (variant.available === cheapest.available
      ? variant.price_cents < cheapest.price_cents
      : variant.available)) {
      cheapest = variant;
    }
  }
  return cheapest;
}

export const formatCatalogPrice = (cents: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(cents / 100);
