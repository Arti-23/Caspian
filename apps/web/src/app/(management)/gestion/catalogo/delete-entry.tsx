import { ManagementDeleteDialog } from "../../_components/management-delete-dialog";
import { deleteCatalogEntry } from "./actions";

export function DeleteEntry({ id, revision, kind, name }: { id: string; revision: number; kind: "product" | "category"; name: string }) {
  return <ManagementDeleteDialog label={`Eliminar ${name}`} title={kind === "category" ? "Eliminar categoría" : "Eliminar producto"}
    description={`Se eliminará «${name}» del catálogo.`} confirmLabel="Eliminar definitivamente" action={deleteCatalogEntry} fields={<>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="revision" value={revision} />
      <input type="hidden" name="kind" value={kind} />
    </>} />;
}
