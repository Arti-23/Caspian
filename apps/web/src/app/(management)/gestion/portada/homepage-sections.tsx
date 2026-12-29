import type { HomepageTitles } from "../../../../shared/catalog/homepage-titles";
import type { StorefrontMedia } from "../../../../shared/catalog/storefront-products";
import type { Theme } from "../../../../shared/theme/presets";
import { ManagementAccordionSection, ManagementFeedback } from "../../_components/management-page";
import type { requireManagementAccess } from "../access";
import type { ImageOption } from "../image-picker";
import { HomepageBlock } from "./homepage-block";

export async function HomepageSections({ client, theme, images, titles, titlesUnavailable }: {
  client: Awaited<ReturnType<typeof requireManagementAccess>>; theme: Theme; images: ImageOption[] | null; titles: HomepageTitles;
  titlesUnavailable: boolean;
}) {
  const [categories, products] = await Promise.all([
    client.from("categories").select("id,name,home_position,home_media_id")
      .eq("published", true).order("home_position", { nullsFirst: false }).order("id"),
    client.from("products").select("id,name,slug,description,home_position,variants(id,name,attributes,price_cents,is_default),product_media(media_assets(id,kind,alt_text))")
      .eq("published", true).order("home_position", { nullsFirst: false }).order("created_at", { ascending: false }).order("id")
      .order("position", { referencedTable: "product_media" })
      .order("created_at", { referencedTable: "variants" }).order("id", { referencedTable: "variants" })
      .overrideTypes<{ product_media: { media_assets: StorefrontMedia | null }[] }[]>(),
  ]);
  return (
    <>
      <ManagementAccordionSection title="Categorías principales" description="Ordená las categorías y elegí su foto de portada.">
        {categories.data && images ? <HomepageBlock kind="category" theme={theme} images={images} headingText={titles.categories}
          titleUnavailable={titlesUnavailable}
          items={categories.data.map(({ id, name }) => ({ id, name }))}
          initial={categories.data.flatMap(({ id, home_position, home_media_id }) =>
            home_position !== null && home_media_id ? [{ id, image_id: home_media_id }] : [])} />
          : <ManagementFeedback error="No pudimos cargar las categorías de portada." />}
      </ManagementAccordionSection>
      <ManagementAccordionSection title="Productos destacados" description="Elegí qué tarjetas se muestran en Inicio y en qué orden.">
        {products.data ? <HomepageBlock kind="product" theme={theme} headingText={titles.featured} titleUnavailable={titlesUnavailable}
          initial={products.data.flatMap(({ id, home_position }) => home_position !== null ? [{ id }] : [])}
          items={products.data.map(({ id, name, slug, description, variants, product_media }) => {
            const media = product_media.flatMap(({ media_assets: asset }) =>
              asset ? [{ ...asset, src: `/gestion/media/${asset.id}` }] : []);
            return { id, name, photo: media.find(({ kind }) => kind === "image")?.src,
              product: { id, name, slug, description, media,
                variants: variants.map((variant) => ({ ...variant, available: true, original_price_cents: variant.price_cents })) } };
          })} />
          : <ManagementFeedback error="No pudimos cargar los productos destacados." />}
      </ManagementAccordionSection>
    </>
  );
}
