import { selectedProductVariant, type PublicVariant } from "./product-selection";
import type { catalogFilters } from "./public-filters";
import type { StorefrontProduct } from "./storefront-products";

export const sampleCategories = [
  { slug: "cartucheras", name: "Cartucheras", image: { src: "/storefront/cartucheras.webp", alt_text: "Cartuchera de rayas al lado de un cuaderno y lápices" } },
  { slug: "neceseres", name: "Neceseres", image: { src: "/storefront/neceseres.webp", alt_text: "Neceser rosa Arcilla junto a un espejo" } },
  { slug: "bolsas", name: "Bolsas", image: { src: "/storefront/bolsas.webp", alt_text: "Bolsa Cuadritos llevada al hombro" } },
];

type SampleVariant = [id: string, name: string, price: number, size?: string, oldPrice?: number, available?: boolean];

function sample(slug: string, key: string, name: string, description: string, category: string, options: SampleVariant[]): StorefrontProduct {
  const variants = options.map(([id, label, price, size, oldPrice = price, available = true]): PublicVariant => ({
    id, name: label, is_default: !label, available, price_cents: price, original_price_cents: oldPrice,
    attributes: size ? { Tamaño: size } : {},
  }));
  return { id: slug, slug, name, description, category, variants,
    media: [key, key + "-alternate"].map((image, index) => ({
      id: image, kind: "image", alt_text: name + (index ? " en tres cuartos" : ""), src: "/storefront/samples/" + image + ".webp",
    })),
  };
}

export const sampleProducts = [
  sample("cartuchera-rayitas", "rayitas", "Cartuchera Rayitas", "Lona amarilla con rayitas azules, forro de algodón y cierre superior.", "cartucheras", [
    ["rayitas-chica", "Chica", 980_000, "18 × 8 cm", 1_150_000], ["rayitas-grande", "Grande", 1_290_000, "24 × 10 cm"],
  ]),
  sample("neceser-arcilla", "arcilla", "Neceser Arcilla", "Neceser de algodón rosa arcilla con base amplia y cierre de color crudo.", "neceseres", [
    ["arcilla-mediano", "Mediano", 1_560_000, "20 × 15 cm"], ["arcilla-grande", "Grande", 1_850_000, "40 × 20 cm", 1_850_000, false],
  ]),
  sample("bolsa-cuadritos", "cuadritos", "Bolsa Cuadritos", "Bolsa de lona cruda con bolsillo exterior en damero azul y asas de algodón.", "bolsas", [
    ["cuadritos-unica", "", 1_980_000, undefined, 2_200_000],
  ]),
  sample("cartuchera-bosque", "bosque", "Cartuchera Bosque", "Estuche fino de lona verde bosque para lápices y marcadores.", "cartucheras", [["bosque-unica", "", 870_000]]),
  sample("neceser-reticula", "reticula", "Neceser Retícula", "Algodón crudo y bordado azul para organizar las cosas chicas.", "neceseres", [["reticula-unico", "", 1_430_000]]),
  sample("bolsa-tomate", "tomate", "Bolsa Tomate", "Bolsa plegable de lona roja con un asa larga para llevar al hombro.", "bolsas", [["tomate-unica", "", 1_750_000, undefined, 1_750_000, false]]),
];

const searchable = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es-AR");

export function filterSampleProducts(filters: ReturnType<typeof catalogFilters>) {
  const query = searchable(filters.query);
  const results = sampleProducts.filter((product) => (!filters.category || product.category === filters.category)
    && (!filters.available || product.variants.some((variant) => variant.available))
    && searchable(product.name + " " + product.description).includes(query));
  const price = (product: StorefrontProduct) => selectedProductVariant(product.variants)?.price_cents ?? 0;
  if (filters.order === "price-low") results.sort((a, b) => price(a) - price(b));
  if (filters.order === "price-high") results.sort((a, b) => price(b) - price(a));
  if (filters.order === "name") results.sort((a, b) => a.name.localeCompare(b.name, "es-AR"));
  return results.slice((filters.page - 1) * 24, filters.page * 24 + 1);
}
