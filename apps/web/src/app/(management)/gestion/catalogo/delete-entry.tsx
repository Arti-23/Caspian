import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../../shared/ui/dialog";
import { Button } from "../../../../shared/ui/button";
import { deleteCatalogEntry } from "./actions";

export function DeleteEntry({ id, revision, kind, name }: { id: string; revision: number; kind: "product" | "category"; name: string }) {
  return (
    <DialogRoot>
      <DialogTrigger variant="destructive">Eliminar</DialogTrigger>
      <DialogContent title="Confirmar borrado" description={"Se eliminará «" + name + "» del catálogo."}>
        <form action={deleteCatalogEntry} className="mt-4 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="revision" value={revision} />
          <input type="hidden" name="kind" value={kind} />
          <DialogClose variant="secondary">Cancelar</DialogClose>
          <Button variant="destructive" type="submit">Eliminar definitivamente</Button>
        </form>
      </DialogContent>
    </DialogRoot>
  );
}
