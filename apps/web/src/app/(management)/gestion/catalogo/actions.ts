"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { parseCatalogRevision, parseCategoryForm, parseProductForm, uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

const catalog = "/gestion/catalogo";
const categories = "/gestion/categorias";

function productMediaIds(form: FormData) {
  const ids = form.getAll("media");
  if (ids.length > 100 || new Set(ids).size !== ids.length ||
    !ids.every((id): id is string => typeof id === "string" && uuidPattern.test(id))) return;
  return ids;
}

export async function saveCategory(form: FormData) {
  const client = await requireManagementAccess();
  const category = parseCategoryForm(form);
  if (!category) redirect(categories + "?error=datos");
  const { id, revision, ...values } = category;
  const result = id && revision !== undefined ? await client.from("categories")
    .update({ ...values, revision: revision + 1 }).eq("id", id).eq("revision", revision).select("id").maybeSingle() :
    await client.from("categories").insert(values).select("id").single();
  if (result.error?.code === "23505") redirect(categories + "?error=slug");
  if (result.error || !result.data) redirect(categories + "?error=guardado");
  revalidatePath(categories);
  redirect(categories + "?ok=categoria");
}

export async function saveProduct(_previousMessage: string, form: FormData): Promise<string> {
  const client = await requireManagementAccess();
  const values = parseProductForm(form);
  if (!values) return "Revisá los campos, los precios y las variantes antes de guardar.";
  const { target, expected_revision, ...fields } = values;
  const images = target ? [] : productMediaIds(form);
  if (!images || (!target && !images.length)) return "Subí al menos una foto para crear el producto.";
  const { data, error } = target
    ? await client.rpc("save_catalog_product", { target, expected_revision, ...fields })
    : await client.rpc("create_catalog_product_with_photos", { ...fields, media_ids: images });
  if (error?.code === "23505") return "Ese slug ya está en uso.";
  if (error?.code === "40001") return "El producto cambió desde que lo abriste. Recargá antes de guardar.";
  if (!target && error?.code === "23503") return "No pudimos guardar las fotos o categorías elegidas. Revisalas y volvé a intentar.";
  if (error) return "No pudimos guardar el producto. Revisá los datos e intentá de nuevo.";
  if (typeof data !== "string" || !uuidPattern.test(data)) return "No pudimos confirmar el guardado del producto.";
  const destination = catalog + "?ok=producto&producto=" + data;
  revalidatePath(catalog);
  redirect(destination, RedirectType.replace);
}

export async function deleteCatalogEntry(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const kind = form.get("kind");
  const path = kind === "category" ? categories : catalog;
  const revision = parseCatalogRevision(form.get("revision"));
  if (typeof id !== "string" || !uuidPattern.test(id) || revision === undefined || (kind !== "category" && kind !== "product")) {
    redirect(path + "?error=datos");
  }
  const { data, error } = await client.from(kind === "category" ? "categories" : "products")
    .delete().eq("id", id).eq("revision", revision).select("id").maybeSingle();
  if (error || !data) redirect(path + "?error=borrado");
  revalidatePath(path);
  redirect(path + "?ok=borrado", RedirectType.replace);
}

export async function moveProductToDraft(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const revision = parseCatalogRevision(form.get("revision"));
  if (typeof id !== "string" || !uuidPattern.test(id) || revision === undefined) {
    redirect(catalog + "?error=datos");
  }

  const { data, error } = await client.from("products").update({ published: false, revision: revision + 1 })
    .eq("id", id).eq("revision", revision).eq("published", true).select("id").maybeSingle();
  if (error || !data) redirect(catalog + "?error=borrador");

  revalidatePath(catalog);
  revalidatePath(catalog + "/productos/" + id);
  redirect(catalog + "?ok=borrador&producto=" + id, RedirectType.replace);
}

export async function duplicateProduct(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const request = form.get("request");
  const revision = parseCatalogRevision(form.get("revision"));
  if (typeof id !== "string" || !uuidPattern.test(id) || typeof request !== "string" ||
    !uuidPattern.test(request) || revision === undefined) redirect(catalog + "?error=datos");
  const { data, error } = await client.rpc("duplicate_catalog_product", {
    source: id, expected_revision: revision, request_id: request,
  });
  if (error || typeof data !== "string" || !uuidPattern.test(data)) {
    redirect(catalog + (error?.code === "40001" ? "?error=revision" : "?error=copia"));
  }
  redirect(catalog + "/productos/" + data + "?duplicado=1");
}

export async function saveProductMedia(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const revision = parseCatalogRevision(form.get("revision"));
  const media = productMediaIds(form);
  if (typeof id !== "string" || !uuidPattern.test(id) || revision === undefined || !media) {
    redirect(catalog + "?error=datos");
  }
  const { error } = await client.rpc("replace_ordered_product_media", { product: id, expected_revision: revision, media_ids: media });
  const editor = catalog + "/productos/" + id;
  if (error) redirect(editor + "?archivos=error");
  revalidatePath(catalog);
  redirect(editor + "?archivos=ok");
}
