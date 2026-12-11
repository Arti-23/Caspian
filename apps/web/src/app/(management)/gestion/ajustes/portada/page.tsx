import { TextLink } from "../../../../../shared/ui/text-link";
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
    <main className="mx-auto grid max-w-4xl gap-6 px-5 py-8 sm:px-8">
      <header className="grid gap-3">
        <TextLink href="/gestion/ajustes" className="w-fit">Volver a Ajustes</TextLink>
        <h1 className="text-3xl font-semibold">Contenido de portada</h1>
        <p>Las posiciones más bajas aparecen primero. Dejá la posición vacía para retirar un elemento de portada. Solo aparecen elementos publicados.</p>
      </header>
      {params.ok && <p role="status">Portada guardada.</p>}
      {params.error && <p role="alert">{params.error === "datos"
        ? "Revisá la posición y elegí una imagen para mostrar la categoría."
        : "No pudimos guardar la portada."}</p>}
      {categories.error || products.error || images.error ? <p role="alert">No pudimos cargar el contenido de portada.</p> : (
        <>
          <section className="grid gap-3" aria-labelledby="manage-home-categories">
            <h2 id="manage-home-categories" className="text-xl font-semibold">Categorías principales</h2>
            <p className="text-sm">Elegí una imagen para cada categoría que muestres. Al retirar una categoría, la imagen sigue disponible en la biblioteca.</p>
            {categories.data.length === 0 && <p>Publicá una categoría para agregarla a la portada.</p>}
            {(categories.data as CategoryPlacement[]).map((category) => (
              <details key={category.id} className="rounded-card border border-border px-4">
                <summary className="min-h-11 content-center">{category.name} · {category.published ? category.home_position ?? "Sin mostrar" : "Borrador"}</summary>
                <PlacementForm key={category.home_media_id ?? "empty"} item={category} categoryImages={images.data} />
              </details>
            ))}
          </section>
          <section className="grid gap-3" aria-labelledby="manage-home-products">
            <h2 id="manage-home-products" className="text-xl font-semibold">Productos destacados</h2>
            {products.data.length === 0 && <p>Publicá un producto para destacarlo.</p>}
            {(products.data as Placement[]).map((product) => (
              <details key={product.id} className="rounded-card border border-border px-4">
                <summary className="min-h-11 content-center">{product.name} · {product.published ? product.home_position ?? "Sin destacar" : "Borrador"}</summary>
                <PlacementForm item={product} />
              </details>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
