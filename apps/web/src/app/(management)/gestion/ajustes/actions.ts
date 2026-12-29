"use server";

import { revalidatePath } from "next/cache";
import { uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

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
