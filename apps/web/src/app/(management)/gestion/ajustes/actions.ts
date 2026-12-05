"use server";

import { redirect } from "next/navigation";
import { uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

const path = "/gestion/ajustes";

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

export async function publishSettings(form: FormData) {
  const client = await requireManagementAccess();
  const name = text(form, "name");
  const phone = text(form, "whatsapp");
  const logo = form.get("logo");
  if (!name || name.length > 80 || (phone && !/^[1-9][0-9]{7,14}$/u.test(phone)) ||
    (logo !== null && (typeof logo !== "string" || (logo !== "" && !await activeImage(client, logo))))) {
    redirect(path + "?error=datos");
  }
  const values = {
    display_name: name, whatsapp_number: phone || null,
    ...(logo === null ? {} : { logo_media_id: logo || null }),
  };
  const saved = await client.from("store_settings").update(values).eq("id", true).select("id").maybeSingle();
  if (saved.error) redirect(path + "?error=guardado");
  if (!saved.data) {
    const { error } = await client.from("store_settings").insert({ id: true, ...values });
    if (error) redirect(path + "?error=guardado");
  }
  redirect(path + "?ok=1");
}

export async function saveBanner(form: FormData) {
  const client = await requireManagementAccess();
  const id = text(form, "id");
  const media = text(form, "media");
  const heading = text(form, "heading");
  const description = text(form, "description");
  const position = text(form, "position");
  if ((id && !uuidPattern.test(id)) || !heading || heading.length > 160 || description.length > 500 || !/^\d{1,6}$/u.test(position) ||
    !await activeImage(client, media)) redirect(path + "?error=datos");
  const values = { heading, description: description || null, media_id: media, position: Number(position), published: form.get("published") === "on" };
  const result = id ? await client.from("banners").update(values).eq("id", id).select("id").maybeSingle() :
    await client.from("banners").insert(values).select("id").single();
  redirect(path + (result.error || !result.data ? "?error=guardado" : "?ok=1"));
}
