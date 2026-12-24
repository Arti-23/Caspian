import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { uuidPattern } from "../../../../../../shared/catalog/management-form";
import { loadPublicStore } from "../../../../../../shared/catalog/public-store";
import { Button } from "../../../../../../shared/ui/button";
import { StatusBadge } from "../../../../../../shared/ui/status-badge";
import { ManagementIcon } from "../../../../_components/management-icon";
import { ManagementFeedback, ManagementPage, ManagementSection } from "../../../../_components/management-page";
import { requireManagementAccess } from "../../../access";
import { duplicateProduct } from "../../actions";
import { DeleteEntry } from "../../delete-entry";
import { ProductEditor } from "./editor";
import { ProductMediaForm, type ProductAsset } from "./product-media-form";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ duplicado?: string; archivos?: string }>;
}) {
  const client = await requireManagementAccess();
  const { id } = await params;
  const { duplicado, archivos } = await searchParams;
  const create = id === "nuevo";
  if (!create && !uuidPattern.test(id)) notFound();
  const [categories, product, { theme }] = await Promise.all([
    client.from("categories").select("id,name").order("name"),
    create ? null : client.from("products")
      .select("id,name,slug,description,published,revision,variants(id,name,attributes,price_cents,is_default),product_categories(category_id),product_media(media_id,media_assets(id,alt_text,kind))")
      .eq("id", id).order("created_at", { referencedTable: "variants" }).order("id", { referencedTable: "variants" })
      .order("position", { referencedTable: "product_media" }).maybeSingle()
      .overrideTypes<{ product_media: { media_id: string; media_assets: ProductAsset | null }[] }>(),
    loadPublicStore(),
  ]);
  const failed = categories.error || product?.error;
  if (!failed && !create && !product?.data) notFound();
  const assets = (product?.data?.product_media ?? []).map((link) =>
    link.media_assets ?? { id: link.media_id, alt_text: "Archivo asociado", kind: null });
  return (
    <ManagementPage title={product?.data?.name ?? "Nuevo producto"} back={{ href: "/gestion/catalogo", label: "Volver a Productos" }}
      actions={product?.data && <StatusBadge tone={product.data.published ? "success" : "neutral"}>
        {product.data.published ? "Publicado" : "Borrador"}
      </StatusBadge>}>
      <ManagementFeedback success={duplicado === "1" && "Copia guardada como borrador."} />
      <ManagementFeedback success={archivos === "ok" && "Imágenes guardadas."}
        error={archivos === "error" && "No pudimos asociar las imágenes. Volvé a cargarlas desde este producto."} />
      <ManagementFeedback error={archivos === "orden" && "Guardamos las imágenes. Revisá el orden y volvé a guardarlo."} />
      <ManagementFeedback error={archivos === "publicacion" && "El producto y sus imágenes quedaron guardados. Revisá el estado antes de volver a publicar."} />
      {failed ? <ManagementFeedback error="No pudimos cargar el producto." /> : (
        <>
          <ProductEditor product={product?.data ?? undefined} categories={categories.data ?? []} theme={theme}
            initialVariants={product?.data?.variants ?? []} initialAssets={assets}
            categoryIds={(product?.data?.product_categories ?? []).map((link) => link.category_id)} />
          {product?.data && (
            <ManagementSection id="multimedia" title="Fotos y videos">
              <ProductMediaForm key={product.data.id + ":" + product.data.revision} id={product.data.id}
                revision={product.data.revision} assets={assets} />
            </ManagementSection>
          )}
          {product?.data && (
            <div className="flex flex-wrap gap-3">
              <form action={duplicateProduct}>
                <input type="hidden" name="id" value={product.data.id} />
                <input type="hidden" name="revision" value={product.data.revision} />
                <input type="hidden" name="request" value={randomUUID()} />
                <Button variant="secondary" type="submit" className="gap-2"><ManagementIcon name="copy" /> Duplicar como borrador</Button>
              </form>
              <DeleteEntry id={product.data.id} revision={product.data.revision} name={product.data.name} kind="product" />
            </div>
          )}
        </>
      )}
    </ManagementPage>
  );
}
