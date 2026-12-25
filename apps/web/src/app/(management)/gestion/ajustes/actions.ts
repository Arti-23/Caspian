"use server";

import { revalidatePath } from "next/cache";
import { uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

export type Banner = { id: string; heading: string; description: string | null; media_id: string; published: boolean };
export type BannerSave = { snapshot: Banner[]; message?: string; error?: boolean };
export type BrandingSave = { message?: string; error?: boolean };

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function activeImage(client: Awaited<ReturnType<typeof requireManagementAccess>>, id: string) {
  if (!uuidPattern.test(id)) return false;
  const { data, error } = await client.from("media_assets").select("id")
    .eq("id", id).eq("kind", "image").eq("deleting", false).maybeSingle();
  return !error && Boolean(data);
}

export async function publishSettings(_previous: BrandingSave, form: FormData): Promise<BrandingSave> {
  const client = await requireManagementAccess();
  const name = text(form, "name");
  const phone = text(form, "whatsapp");
  const logo = form.get("logo");
  if (!name || name.length > 80 || (phone && !/^[1-9][0-9]{7,14}$/u.test(phone)) ||
    (logo !== null && (typeof logo !== "string" || (logo !== "" && !await activeImage(client, logo))))) {
    return { error: true, message: "Revisá el nombre, el número de WhatsApp y la imagen del logo." };
  }
  const values = {
    display_name: name, whatsapp_number: phone || null,
    ...(logo === null ? {} : { logo_media_id: logo || null }),
  };
  const saved = await client.from("store_settings").update(values).eq("id", true).select("id").maybeSingle();
  const failure = { error: true, message: "No pudimos guardar los datos de la tienda." };
  if (saved.error) return failure;
  if (!saved.data) {
    const { error } = await client.from("store_settings").insert({ id: true, ...values });
    if (error) return failure;
  }
  revalidatePath("/", "layout");
  return { message: "Datos de la tienda guardados." };
}

export async function saveBanners(previous: BannerSave, form: FormData): Promise<BannerSave> {
  const client = await requireManagementAccess();
  const invalid = { snapshot: previous.snapshot, error: true, message: "Cada banner necesita un título y una imagen válida." };
  let payload: unknown;
  let removed: unknown;
  try {
    payload = JSON.parse(text(form, "banners"));
    removed = JSON.parse(text(form, "removed"));
  } catch { return invalid; }
  if (!Array.isArray(payload) || payload.length > 1000 || !Array.isArray(removed) ||
    removed.length > 1000 || removed.some((id) => typeof id !== "string" || !uuidPattern.test(id))) return invalid;
  const desired: Banner[] = [];
  for (const entry of payload) {
    if (!entry || typeof entry.id !== "string" || !uuidPattern.test(entry.id) ||
      typeof entry.heading !== "string" || !entry.heading.trim() || entry.heading.trim().length > 160 ||
      (entry.description !== null && (typeof entry.description !== "string" || entry.description.trim().length > 500)) ||
      typeof entry.media_id !== "string" || !uuidPattern.test(entry.media_id) || typeof entry.published !== "boolean") return invalid;
    desired.push({ id: entry.id, heading: entry.heading.trim(), description: entry.description?.trim() || null,
      media_id: entry.media_id, published: entry.published });
  }
  const { error } = await client.rpc("save_store_banners", { expected: previous.snapshot, desired, removed });
  if (error) return { snapshot: previous.snapshot, error: true, message: error.code === "40001"
    ? "Los banners cambiaron desde que los abriste. Recargá para ver la versión guardada."
    : "No pudimos guardar el hero. Revisá las fotos y sus estados, o recargá para ver los cambios recientes." };
  revalidatePath("/");
  return { snapshot: desired, message: "Cambios del hero guardados." };
}
