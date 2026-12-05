import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { uuidPattern } from "../../../../../../shared/catalog/management-form";
import { TextLink } from "../../../../../../shared/ui/text-link";
import { Button } from "../../../../../../shared/ui/button";
import { requireManagementAccess } from "../../../access";
import { duplicateProduct } from "../../actions";
import { DeleteEntry } from "../../delete-entry";
import { ProductEditor } from "./editor";
import { ProductMediaForm } from "./product-media-form";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ duplicado?: string; archivos?: string }>;
}) {
  const client = await requireManagementAccess();
  const { id } = await params;
  const { duplicado, archivos } = await searchParams;
  const create = id === "nuevo";
  if (!create && !uuidPattern.test(id)) notFound();
  const [categories, product, library] = await Promise.all([
    client.from("categories").select("id,name").order("name"),
    create ? null : client.from("products")
      .select("id,name,slug,description,published,revision,variants(id,name,attributes,price_cents,available,is_default),product_categories(category_id),product_media(media_id)")
      .eq("id", id).order("created_at", { referencedTable: "variants" }).order("id", { referencedTable: "variants" }).maybeSingle(),
    create ? null : client.from("media_assets").select("id,alt_text,kind").eq("deleting", false).order("created_at", { ascending: false }),
  ]);
  const failed = categories.error || product?.error || library?.error;
  if (!failed && !create && !product?.data) notFound();
  const attached = new Set((product?.data?.product_media ?? []).map((link) => link.media_id));
  const assets = new Map((library?.data ?? []).map((asset) => [asset.id, asset]));
  for (const id of attached) {
    if (!assets.has(id)) assets.set(id, { id, alt_text: "Archivo asociado", kind: null });
  }
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-6 py-10">
      <TextLink href="/gestion/catalogo">Volver al catálogo</TextLink>
      <h1 className="text-3xl font-semibold">{product?.data?.name ?? "Nuevo producto"}</h1>
      {duplicado === "1" && <p role="status">Copia guardada como borrador.</p>}
      {archivos === "ok" && <p role="status">Archivos asociados.</p>}
      {archivos === "error" && <p role="alert">No pudimos asociar los archivos. Volvé a intentar con el producto actualizado.</p>}
      {failed ? <p role="alert">No pudimos cargar el producto.</p> : (
        <>
          <ProductEditor product={product?.data ?? undefined} categories={categories.data ?? []}
            initialVariants={product?.data?.variants ?? []}
            categoryIds={(product?.data?.product_categories ?? []).map((link) => link.category_id)} />
          {product?.data && (
            <ProductMediaForm key={product.data.id + ":" + product.data.revision} id={product.data.id}
              revision={product.data.revision} assets={[...assets.values()]} attached={[...attached]} />
          )}
          {product?.data && (
            <div className="flex flex-wrap gap-3">
              <form action={duplicateProduct}>
                <input type="hidden" name="id" value={product.data.id} />
                <input type="hidden" name="revision" value={product.data.revision} />
                <input type="hidden" name="request" value={randomUUID()} />
                <Button variant="secondary" type="submit">Duplicar como borrador</Button>
              </form>
              <DeleteEntry id={product.data.id} revision={product.data.revision} name={product.data.name} kind="product" />
            </div>
          )}
        </>
      )}
    </main>
  );
}
