import Image from "next/image";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { StatusBadge } from "../../../../shared/ui/status-badge";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementFeedback, ManagementFields, ManagementPage } from "../../_components/management-page";
import { ManagementCreateCard, ManagementEditActions, ManagementRecordCard } from "../../_components/management-record-card";
import { requireManagementAccess } from "../access";
import { saveCategory } from "../catalogo/actions";
import { DeleteEntry } from "../catalogo/delete-entry";

export const dynamic = "force-dynamic";

type Category = { id: string; revision: number; name: string; slug: string; published: boolean };

function CategoryForm({ category }: { category?: Category }) {
  const formId = category ? `categoria-${category.id}` : "categoria-nueva";
  return (
    <div className="grid min-w-0 gap-3">
      <form id={formId} action={saveCategory} className="grid gap-3">
        {category && <input name="id" type="hidden" value={category.id} />}
        {category && <input name="revision" type="hidden" value={category.revision} />}
        <ManagementFields>
          <label className="grid gap-1">Nombre<Input name="name" required maxLength={160} defaultValue={category?.name} /></label>
          <label className="grid gap-1">Slug
            <Input name="slug" required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={category?.slug} />
          </label>
        </ManagementFields>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="published" defaultChecked={category?.published} /> Publicada
        </label>
      </form>
      {category ? <ManagementEditActions formId={formId} label="Guardar categoría" recordName={category.name}>
        <DeleteEntry id={category.id} revision={category.revision} name={category.name} kind="category" />
      </ManagementEditActions> : <Button form={formId} type="submit" className="w-fit gap-2">
        <ManagementIcon name="plus" /> Crear categoría
      </Button>}
    </div>
  );
}

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const client = await requireManagementAccess();
  const [params, categories] = await Promise.all([
    searchParams, client.from("categories").select("id,name,slug,published,revision,home_media_id").order("name"),
  ]);
  const error = params.error === "slug" ? "Ese slug ya está en uso." :
    params.error === "datos" ? "Revisá el nombre y el slug de la categoría." :
    params.error === "borrado" ? "No pudimos eliminar la categoría. Volvé a abrirla e intentá de nuevo." :
    params.error ? "No pudimos guardar la categoría." :
    categories.error ? "No pudimos cargar las categorías." : "";
  const success = params.ok === "categoria" ? "Categoría guardada." : params.ok === "borrado" ? "Categoría eliminada." : "";

  return (
    <ManagementPage title="Categorías">
      <ManagementFeedback error={error} success={success} />
      {categories.data && <>
        <ManagementCreateCard title="Nueva categoría" description="Agrupá productos para que sea más fácil encontrarlos.">
          <CategoryForm />
        </ManagementCreateCard>
        <section aria-labelledby="categorias-catalogo" className="grid gap-3">
          <h2 id="categorias-catalogo" className="text-lg font-semibold">Categorías del catálogo</h2>
          {categories.data.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay categorías.</p> :
            <ul className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {categories.data.map((category) => <li key={category.id + ":" + category.revision} className="min-w-0">
                <ManagementRecordCard title={category.name} subtitle={category.slug}
                  visual={<span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-control bg-accent-subtle text-accent-subtle-foreground">
                    {category.home_media_id ? <Image src={`/gestion/media/${category.home_media_id}`} alt="" fill sizes="48px"
                      unoptimized className="object-cover" /> : <ManagementIcon name="category" />}
                  </span>}
                  status={<StatusBadge tone={category.published ? "success" : "neutral"}>{category.published ? "Publicada" : "Borrador"}</StatusBadge>}>
                  <CategoryForm category={category} />
                </ManagementRecordCard>
              </li>)}
            </ul>}
        </section>
      </>}
    </ManagementPage>
  );
}
