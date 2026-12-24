"use server";

import { revalidatePath } from "next/cache";
import { uuidPattern } from "../../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../../access";

type Entry = { id: string; image_id?: string };
export type HomepageSave = { snapshot: Entry[]; message?: string; error?: boolean };

export async function saveHomepageBlock(previous: HomepageSave, form: FormData): Promise<HomepageSave> {
  const client = await requireManagementAccess();
  const kind = form.get("kind");
  const payload = form.get("order");
  const invalid = { snapshot: previous.snapshot, message: "Revisá la lista y la foto de cada categoría antes de guardar.", error: true };
  if ((kind !== "category" && kind !== "product") || typeof payload !== "string") return invalid;
  let entries: unknown;
  try { entries = JSON.parse(payload); } catch { return invalid; }
  if (!Array.isArray(entries) || entries.length > 1000) return invalid;
  const desired: Entry[] = [];
  for (const entry of entries) {
    if (!entry || typeof entry.id !== "string" || !uuidPattern.test(entry.id)) return invalid;
    if (kind === "category") {
      if (typeof entry.image_id !== "string" || !uuidPattern.test(entry.image_id)) return invalid;
      desired.push({ id: entry.id, image_id: entry.image_id });
    } else {
      desired.push({ id: entry.id });
    }
  }
  if (new Set(desired.map(({ id }) => id)).size !== desired.length) return invalid;
  const { error } = await client.rpc("save_homepage_block", { block: kind, expected: previous.snapshot, desired });
  if (error) return {
    snapshot: previous.snapshot, error: true,
    message: error.code === "40001" ? "La portada cambió desde que la abriste. Recargá para ver el orden guardado."
      : error.code === "23503" ? "Una de las fotos ya no está disponible. Elegí otra y volvé a guardar."
      : error.code === "22023" ? "Hay un elemento que ya no está publicado. Recargá la lista para continuar."
      : "No pudimos guardar este bloque. Volvé a intentarlo.",
  };
  revalidatePath("/");
  return { snapshot: desired, message: "Cambios guardados en la portada." };
}
