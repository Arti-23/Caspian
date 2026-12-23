import type { PublicVariant } from "./product-selection";

export type StorefrontMedia = {
  id: string;
  kind: "image" | "video";
  alt_text: string;
  src?: string;
};

export type StorefrontProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  variants: readonly PublicVariant[];
  media: readonly StorefrontMedia[];
  category?: string;
};

export const storefrontMediaPath = (media: Pick<StorefrontMedia, "id" | "src">) => media.src ?? "/media/" + encodeURIComponent(media.id);

export function storefrontSelection(variants: readonly PublicVariant[], id?: string) {
  return variants.find((variant) => variant.id === id) ?? variants.find((variant) => variant.available) ?? variants[0];
}

export function storefrontVariantLabel(variant: PublicVariant) {
  const size = Object.entries(variant.attributes ?? {}).find(([label]) =>
    ["tamaño", "medida", "medidas", "size"].includes(label.toLocaleLowerCase("es-AR")))?.[1];
  const label = typeof size === "string" || typeof size === "number" ? String(size).trim() : "";
  return /\d/.test(label) ? label : variant.name;
}
