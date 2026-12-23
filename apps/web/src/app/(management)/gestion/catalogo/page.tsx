import Link from "next/link";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { StatusBadge } from "../../../../shared/ui/status-badge";
import { TextLink } from "../../../../shared/ui/text-link";
import { ManagementDisclosure, ManagementFeedback, ManagementPage, ManagementSection } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { saveCategory } from "./actions";
import { DeleteEntry } from "./delete-entry";

export const dynamic = "force-dynamic";

type Category = { id: string; revision: number; name: string; slug: string; published: boolean };

function CategoryForm({ category }: { category?: Category }) {
  return (
    <form action={saveCategory} className="grid gap-3">
      {category && <input name="id" type="hidden" value={category.id} />}
      {category && <input name="revision" type="hidden" value={category.revision} />}
      <label className="grid gap-1">Nombre<Input name="name" required maxLength={160} defaultValue={category?.name} /></label>
      <label className="grid gap-1">Slug
        <Input name="slug" required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={category?.slug} />
      </label>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" name="published" defaultChecked={category?.published} /> Publicada
      </label>
      <Button type="submit">{category ? "Guardar categoría" : "Crear categoría"}</Button>
    </form>
  );
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const client = await requireManagementAccess();
  const [params, categories, products] = await Promise.all([
    searchParams, client.from("categories").select("id,name,slug,published,revision").order("name"),
    client.from("products").select("id,name,published").order("name"),
  ]);
  const message = params.error === "slug" ? "Ese slug ya está en uso." :
    params.error === "revision" ? "El producto cambió. Abrilo de nuevo antes de duplicarlo." :
    params.error === "copia" ? "No pudimos duplicar el producto." :
    params.error ? "No pudimos completar el cambio." : "";
  return (
    <ManagementPage title="Catálogo" actions={
      <Link href="/gestion/catalogo/productos/nuevo" className="ui-button inline-flex min-h-11 items-center px-4 text-sm">Nuevo producto</Link>
    }>
      <ManagementFeedback error={message || (Boolean(categories.error || products.error) && "No pudimos cargar el catálogo.")}
        success={Boolean(params.ok) && "Cambio guardado."} />
      {!categories.error && !products.error && (
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ManagementSection title="Productos">
            {products.data.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay productos.</p> :
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border bg-muted text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-start font-medium">Nombre</th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.data.map((product) => (
                    <tr key={product.id}>
                      <td className="px-3 py-1 [overflow-wrap:anywhere]">
                        <TextLink href={"/gestion/catalogo/productos/" + product.id}>{product.name}</TextLink>
                      </td>
                      <td className="px-3 py-1">
                        <StatusBadge tone={product.published ? "success" : "neutral"}>{product.published ? "Publicado" : "Borrador"}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>}
          </ManagementSection>
          <ManagementSection title="Categorías">
            <ManagementDisclosure label="Nueva categoría"><CategoryForm /></ManagementDisclosure>
            {categories.data.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay categorías.</p>}
            {categories.data.map((category) => (
              <ManagementDisclosure key={category.id} label={category.name}
                status={<StatusBadge tone={category.published ? "success" : "neutral"}>{category.published ? "Publicada" : "Borrador"}</StatusBadge>}>
                <CategoryForm category={category} />
                <DeleteEntry id={category.id} revision={category.revision} name={category.name} kind="category" />
              </ManagementDisclosure>
            ))}
          </ManagementSection>
        </div>
      )}
    </ManagementPage>
  );
}
