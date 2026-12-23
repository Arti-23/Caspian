import { TextLink } from "../../../../../shared/ui/text-link";
import { ManagementDisclosure, ManagementFeedback, ManagementPage, ManagementSection } from "../../../_components/management-page";
import { requireManagementAccess } from "../../access";
import { PlacementForm, type CategoryPlacement, type Placement } from "./placement-form";

export const dynamic = "force-dynamic";

export default async function HomepageSettings({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const client = await requireManagementAccess();
  const [params, categories, products, images] = await Promise.all([
    searchParams,
    client.from("categories").select("id,name,published,home_position,home_media_id")
      .or("published.eq.true,home_position.not.is.null").order("home_position", { nullsFirst: false }).order("name"),
    client.from("products").select("id,name,published,home_position")
      .or("published.eq.true,home_position.not.is.null").order("home_position", { nullsFirst: false }).order("name"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at", { ascending: false }),
  ]);
  return (
    <ManagementPage title="Contenido de portada" back={<TextLink href="/gestion/ajustes">Volver a Ajustes</TextLink>}
      description="Las posiciones más bajas aparecen primero. Dejá la posición vacía para retirar un elemento. Solo aparecen elementos publicados.">
      <ManagementFeedback success={Boolean(params.ok) && "Portada guardada."}
        error={Boolean(params.error) && (params.error === "datos"
          ? "Revisá la posición y elegí una imagen para mostrar la categoría." : "No pudimos guardar la portada.")} />
      {categories.error || products.error || images.error ? <ManagementFeedback error="No pudimos cargar el contenido de portada." /> : (
        <>
          <ManagementSection title="Categorías principales"
            description="Elegí una imagen para cada categoría que muestres. Al retirar una categoría, la imagen sigue en la biblioteca.">
            {categories.data.length === 0 && <p>Publicá una categoría para agregarla a la portada.</p>}
            {(categories.data as CategoryPlacement[]).map((category) => (
              <ManagementDisclosure key={category.id} label={category.name}
                status={category.published ? category.home_position ?? "Sin mostrar" : "Borrador"}>
                <PlacementForm key={category.home_media_id ?? "empty"} item={category} categoryImages={images.data} />
              </ManagementDisclosure>
            ))}
          </ManagementSection>
          <ManagementSection title="Productos destacados">
            {products.data.length === 0 && <p>Publicá un producto para destacarlo.</p>}
            {(products.data as Placement[]).map((product) => (
              <ManagementDisclosure key={product.id} label={product.name}
                status={product.published ? product.home_position ?? "Sin destacar" : "Borrador"}>
                <PlacementForm item={product} />
              </ManagementDisclosure>
            ))}
          </ManagementSection>
        </>
      )}
    </ManagementPage>
  );
}
