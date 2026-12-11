"use server";

import { redirect } from "next/navigation";
import { parseCatalogRevision, parseCategoryForm, parseProductForm, uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

const catalog = "/gestion/catalogo";

export async function saveCategory(form: FormData) {
  const client = await requireManagementAccess();
  const category = parseCategoryForm(form);
  if (!category) redirect(catalog + "?error=datos");
  const { id, revision, ...values } = category;
  const result = id && revision !== undefined ? await client.from("categories")
    .update({ ...values, revision: revision + 1 }).eq("id", id).eq("revision", revision).select("id").maybeSingle() :
    await client.from("categories").insert(values).select("id").single();
  redirect(result.error?.code === "23505" ? catalog + "?error=slug" :
    result.error || !result.data ? catalog + "?error=guardado" : catalog + "?ok=categoria");
}

export async function saveProduct(_previousMessage: string, form: FormData): Promise<string> {
  const client = await requireManagementAccess();
  const values = parseProductForm(form);
  if (!values) return "Revisá los campos, los precios y las variantes antes de guardar.";
  const { error } = await client.rpc("save_catalog_product", values);
  if (error?.code === "23505") return "Ese slug ya está en uso.";
  if (error?.code === "40001") return "El producto cambió desde que lo abriste. Recargá antes de guardar.";
  if (error) return "No pudimos guardar el producto. Revisá los datos e intentá de nuevo.";
  redirect(catalog + "?ok=producto");
}

export async function deleteCatalogEntry(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const kind = form.get("kind");
  const revision = parseCatalogRevision(form.get("revision"));
  if (typeof id !== "string" || !uuidPattern.test(id) || revision === undefined || (kind !== "category" && kind !== "product")) {
    redirect(catalog + "?error=datos");
  }
  const { data, error } = await client.from(kind === "category" ? "categories" : "products")
    .delete().eq("id", id).eq("revision", revision).select("id").maybeSingle();
  redirect(error || !data ? catalog + "?error=borrado" : catalog + "?ok=borrado");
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
  const media = form.getAll("media");
  if (typeof id !== "string" || !uuidPattern.test(id) || revision === undefined ||
    media.length > 100 || media.some((value) => typeof value !== "string" || !uuidPattern.test(value))) {
    redirect(catalog + "?error=datos");
  }
  const { error } = await client.rpc("set_product_media", { product: id, expected_revision: revision, media_ids: media });
  redirect(catalog + "/productos/" + id + (error ? "?archivos=error" : "?archivos=ok"));
}
