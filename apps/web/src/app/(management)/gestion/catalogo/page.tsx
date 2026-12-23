import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { TextLink } from "../../../../shared/ui/text-link";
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
    <main className="mx-auto grid max-w-5xl gap-8 px-6 py-10">
      <header className="grid gap-3"><TextLink href="/gestion">Volver a gestión</TextLink><h1 className="text-3xl font-semibold">Catálogo</h1></header>
      {message && <p role="alert">{message}</p>}
      {params.ok && <p role="status">Cambio guardado.</p>}
      {categories.error || products.error ? <p role="alert">No pudimos cargar el catálogo.</p> : (
        <>
          <section className="grid gap-4">
            <h2 className="text-xl font-semibold">Productos</h2>
            <TextLink href="/gestion/catalogo/productos/nuevo">Nuevo producto</TextLink>
            {products.data.length === 0 && <p>Todavía no hay productos.</p>}
            <ul className="grid gap-3">
              {products.data.map((product) => (
                <li key={product.id} className="flex flex-wrap items-center gap-3">
                  <TextLink href={"/gestion/catalogo/productos/" + product.id}>{product.name}</TextLink>
                  <span>{product.published ? "Publicado" : "Borrador"}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="grid max-w-lg gap-4">
            <h2 className="text-xl font-semibold">Categorías</h2>
            <details><summary className="min-h-11">Nueva categoría</summary><CategoryForm /></details>
            {categories.data.length === 0 && <p>Todavía no hay categorías.</p>}
            {categories.data.map((category) => (
              <details key={category.id} className="grid gap-3">
                <summary className="min-h-11">{category.name} · {category.published ? "Publicada" : "Borrador"}</summary>
                <CategoryForm category={category} />
                <div className="mt-3"><DeleteEntry id={category.id} revision={category.revision} name={category.name} kind="category" /></div>
              </details>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
