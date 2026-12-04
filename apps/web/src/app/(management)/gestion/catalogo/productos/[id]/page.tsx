import { notFound } from "next/navigation";
import { uuidPattern } from "../../../../../../shared/catalog/management-form";
import { TextLink } from "../../../../../../shared/ui/text-link";
import { requireManagementAccess } from "../../../access";
import { DeleteEntry } from "../../delete-entry";
import { ProductEditor } from "./editor";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const client = await requireManagementAccess();
  const { id } = await params;
  const create = id === "nuevo";
  if (!create && !uuidPattern.test(id)) notFound();
  const [categories, product] = await Promise.all([
    client.from("categories").select("id,name").order("name"),
    create ? null : client.from("products")
      .select("id,name,slug,description,published,revision,variants(id,name,attributes,price_cents,available,is_default),product_categories(category_id)")
      .eq("id", id).order("created_at", { referencedTable: "variants" }).order("id", { referencedTable: "variants" }).maybeSingle(),
  ]);
  const failed = categories.error || product?.error;
  if (!failed && !create && !product?.data) notFound();
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-6 py-10">
      <TextLink href="/gestion/catalogo">Volver al catálogo</TextLink>
      <h1 className="text-3xl font-semibold">{product?.data?.name ?? "Nuevo producto"}</h1>
      {failed ? <p role="alert">No pudimos cargar el producto.</p> : (
        <>
          <ProductEditor product={product?.data ?? undefined} categories={categories.data ?? []}
            initialVariants={product?.data?.variants ?? []}
            categoryIds={(product?.data?.product_categories ?? []).map((link) => link.category_id)} />
          {product?.data && <DeleteEntry id={product.data.id} revision={product.data.revision} name={product.data.name} kind="product" />}
        </>
      )}
    </main>
  );
}
