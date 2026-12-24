import { loadPublicStore } from "../../../../../shared/catalog/public-store";
import type { StorefrontMedia } from "../../../../../shared/catalog/storefront-products";
import { ManagementFeedback, ManagementPage, ManagementSection } from "../../../_components/management-page";
import { requireManagementAccess } from "../../access";
import { HomepageBlock } from "./homepage-block";

export const dynamic = "force-dynamic";

export default async function HomepageSettings() {
  const client = await requireManagementAccess();
  const [categories, products, images, { theme }] = await Promise.all([
    client.from("categories").select("id,name,home_position,home_media_id")
      .eq("published", true).order("home_position", { nullsFirst: false }).order("id"),
    client.from("products").select("id,name,slug,description,home_position,variants(id,name,attributes,price_cents,is_default),product_media(media_assets(id,kind,alt_text))")
      .eq("published", true).order("home_position", { nullsFirst: false }).order("created_at", { ascending: false }).order("id")
      .order("position", { referencedTable: "product_media" })
      .order("created_at", { referencedTable: "variants" }).order("id", { referencedTable: "variants" })
      .overrideTypes<{ product_media: { media_assets: StorefrontMedia | null }[] }[]>(),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at", { ascending: false }),
    loadPublicStore(),
  ]);
  return (
    <ManagementPage title="Contenido de portada" back={{ href: "/gestion/ajustes", label: "Volver a Ajustes" }}
      description="Elegí qué elementos publicados aparecen en Inicio. Probá el orden en la vista previa y guardá cada bloque cuando esté listo.">
      <ManagementSection title="Categorías principales" description="Cada imagen de «En cada momento» lleva al catálogo de su categoría.">
        {categories.data && images.data ? <HomepageBlock kind="category" theme={theme} images={images.data}
          items={categories.data.map(({ id, name }) => ({ id, name }))}
          initial={categories.data.flatMap(({ id, home_position, home_media_id }) =>
            home_position !== null && home_media_id ? [{ id, image_id: home_media_id }] : [])} />
          : <ManagementFeedback error="No pudimos cargar las categorías de portada." />}
      </ManagementSection>
      <ManagementSection title="Productos destacados" description="Elegí qué tarjetas aparecen en «Los destacados».">
        {products.data ? <HomepageBlock kind="product" theme={theme}
          initial={products.data.flatMap(({ id, home_position }) => home_position !== null ? [{ id }] : [])}
          items={products.data.map(({ id, name, slug, description, variants, product_media }) => {
            const media = product_media.flatMap(({ media_assets: asset }) =>
              asset ? [{ ...asset, src: `/gestion/media/${asset.id}` }] : []);
            return { id, name, photo: media.find(({ kind }) => kind === "image")?.src,
              product: { id, name, slug, description, media,
                variants: variants.map((variant) => ({ ...variant, available: true, original_price_cents: variant.price_cents })) } };
          })} />
          : <ManagementFeedback error="No pudimos cargar los productos destacados." />}
      </ManagementSection>
    </ManagementPage>
  );
}
