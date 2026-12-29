import { attributeGroups, type AttributeDisplay } from "./attribute-display.ts";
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
  summary?: string;
  highlights?: string;
  attribute_display?: AttributeDisplay[] | null;
  specifications?: Record<string, string | number>;
  care?: string;
  delivery?: string;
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

export function needsVariantPicker(variants: readonly PublicVariant[]) {
  return variants.length > 3 || new Set(variants.map(storefrontVariantLabel)).size < variants.length;
}

const attributePlural: Record<string, string> = {
  dimensions: "medidas", size: "talles", color: "colores", pattern: "estampados",
  material: "materiales", finish: "terminaciones",
};

export function variantOptionSummary(variants: readonly PublicVariant[], display?: readonly AttributeDisplay[] | null) {
  const configured = new Set(display?.map(({ key }) => key));
  return attributeGroups(variants.filter(({ available }) => available), display)
    .filter(({ key, options }) => options.length > 1 && (!configured.size || configured.has(key)))
    .map(({ key, label, kind, options }) => {
      let type: string = kind;
      if (kind === "text") {
        const name = (label || key).trim().toLowerCase();
        if (/^(medidas?|tama[ñn]os?|dimensiones|size)$/u.test(name)) type = "dimensions";
        if (/^talles?$/u.test(name)) type = "size";
      }
      const rank = type === "dimensions" || type === "size" ? 0 : type === "color" ? 1 : 2;
      const plural = attributePlural[type] ?? "opciones de " + (label || key).trim().toLocaleLowerCase("es");
      return { rank, text: options.length + " " + plural };
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 2)
    .map(({ text }) => text)
    .join(" · ");
}
