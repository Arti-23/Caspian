import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Button } from "../../../../shared/ui/button";
import { StatusBadge } from "../../../../shared/ui/status-badge";
import { TextLink } from "../../../../shared/ui/text-link";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementFeedback, ManagementPage } from "../../_components/management-page";
import { ManagementCreateLink } from "../../_components/management-record-card";
import { requireManagementAccess } from "../access";
import { duplicateProduct, moveProductToDraft } from "./actions";
import { DeleteEntry } from "./delete-entry";
import { ProductThumbnail } from "./product-thumbnail";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: {
  searchParams: Promise<{ error?: string; ok?: string; producto?: string; aviso?: string }>;
}) {
  const client = await requireManagementAccess();
  const [params, products] = await Promise.all([
    searchParams,
    client.from("products").select("id,name,published,revision,product_media(media_id,media_assets!inner(kind,deleting))")
      .eq("product_media.media_assets.kind", "image").eq("product_media.media_assets.deleting", false)
      .order("position", { referencedTable: "product_media" }).limit(1, { referencedTable: "product_media" })
      .order("name").order("id"),
  ]);
  const highlighted = (params.ok === "producto" || params.ok === "borrador")
    ? products.data?.find((product) => product.id === params.producto) : undefined;
  const orderedProducts = params.ok === "producto" && highlighted && products.data
    ? [highlighted, ...products.data.filter((product) => product.id !== highlighted.id)] : products.data;
  const warning = params.aviso === "imagenes" ? "El producto quedó como borrador. Abrilo para volver a cargar las imágenes."
    : params.aviso === "publicacion" ? "El producto y sus imágenes se guardaron. Revisá el estado antes de volver a publicarlo." : "";
  const error = params.error === "revision" ? "El producto cambió. Abrilo de nuevo antes de duplicarlo." :
    params.error === "copia" ? "No pudimos duplicar el producto." :
    params.error === "borrador" ? "No pudimos pasar el producto a borrador. Revisá su estado e intentá de nuevo." :
    params.error === "borrado" ? "No pudimos eliminar el producto. Volvé a abrirlo e intentá de nuevo." :
    params.error ? "No pudimos completar el cambio." :
    products.error ? "No pudimos cargar los productos." : "";
  const success = params.ok === "producto" && highlighted ? `Se guardó «${highlighted.name}».` :
    params.ok === "borrador" && highlighted ? `«${highlighted.name}» quedó como borrador.` :
    params.ok === "borrado" ? "Producto eliminado." : "";

  return (
    <ManagementPage title="Productos">
      <ManagementFeedback error={error || warning} success={!warning && success} />
      <ManagementCreateLink href="/gestion/catalogo/productos/nuevo" title="Nuevo producto"
        description="Cargá las fotos, el precio y las variantes de una nueva ficha." />
      {orderedProducts && <section aria-labelledby="productos-catalogo" className="grid gap-3">
        <h2 id="productos-catalogo" className="text-lg font-semibold">Catálogo</h2>
        {orderedProducts.length === 0
        ? <p className="text-sm text-muted-foreground">Todavía no hay productos.</p>
        : <ul className="grid gap-3">
          {orderedProducts.map((product) => {
            const editor = "/gestion/catalogo/productos/" + product.id;
            return <li key={product.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border p-3 text-card-foreground sm:p-4 ${product.id === highlighted?.id ? "border-primary bg-selection" : "border-border bg-card"}`}>
              <div className="flex min-w-0 flex-[1_1_11rem] items-center gap-3">
                <ProductThumbnail id={product.product_media[0]?.media_id} />
                <div className="grid min-w-0 justify-items-start gap-1">
                  <TextLink href={editor} className="font-semibold [overflow-wrap:anywhere]">{product.name}</TextLink>
                  <StatusBadge tone={product.published ? "success" : "neutral"}>
                    {product.published ? "Publicado" : "Borrador"}
                  </StatusBadge>
                </div>
              </div>
              <div className="ms-auto flex shrink-0 items-center justify-end gap-2">
                <Link href={editor} title="Editar" aria-label={`Editar ${product.name}`} data-variant="secondary"
                  className="ui-button inline-flex size-11 items-center justify-center">
                  <ManagementIcon name="edit" />
                </Link>
                <form action={duplicateProduct}>
                  <input type="hidden" name="id" value={product.id} />
                  <input type="hidden" name="revision" value={product.revision} />
                  <input type="hidden" name="request" value={randomUUID()} />
                  <Button type="submit" variant="secondary" className="size-11 p-0!"
                    title="Duplicar como borrador" aria-label={`Duplicar ${product.name} como borrador`}>
                    <ManagementIcon name="copy" />
                  </Button>
                </form>
                {product.published && <form action={moveProductToDraft}>
                  <input type="hidden" name="id" value={product.id} />
                  <input type="hidden" name="revision" value={product.revision} />
                  <Button type="submit" variant="secondary" className="size-11 p-0!"
                    title="Poner en borrador" aria-label={`Poner en borrador el producto ${product.name}`}>
                    <ManagementIcon name="draft" />
                  </Button>
                </form>}
                <DeleteEntry id={product.id} revision={product.revision} name={product.name} kind="product" />
              </div>
            </li>;
          })}
        </ul>}
      </section>}
    </ManagementPage>
  );
}
