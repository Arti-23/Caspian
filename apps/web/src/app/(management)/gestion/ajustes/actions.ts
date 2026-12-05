"use server";

import { redirect } from "next/navigation";
import { uuidPattern } from "../../../../shared/catalog/management-form";
import { fonts } from "../../../../shared/theme/presets";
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
  const logo = text(form, "logo");
  const displayFont = text(form, "displayFont");
  const bodyFont = text(form, "bodyFont");
  if (!name || name.length > 80 || (phone && !/^[1-9][0-9]{7,14}$/u.test(phone)) ||
    !Object.hasOwn(fonts, displayFont) || !Object.hasOwn(fonts, bodyFont) ||
    (logo && !await activeImage(client, logo))) redirect(path + "?error=datos");

  const current = await client.from("store_settings").select("branding").eq("id", true).maybeSingle();
  if (current.error) redirect(path + "?error=guardado");
  const values = {
    display_name: name, whatsapp_number: phone || null, logo_media_id: logo || null,
    branding: { ...current.data?.branding, version: 1, displayFont, bodyFont },
  };
  const result = current.data
    ? await client.from("store_settings").update(values).eq("id", true)
      .eq("branding", JSON.stringify(current.data.branding)).select("id").maybeSingle()
    : await client.from("store_settings").insert({ id: true, ...values }).select("id").single();
  redirect(path + (result.error || !result.data ? "?error=guardado" : "?ok=1"));
}

export async function saveBanner(form: FormData) {
  const client = await requireManagementAccess();
  const id = text(form, "id");
  const media = text(form, "media");
  const heading = text(form, "heading");
  const position = text(form, "position");
  if ((id && !uuidPattern.test(id)) || !heading || heading.length > 160 || !/^\d{1,6}$/u.test(position) ||
    !await activeImage(client, media)) redirect(path + "?error=datos");
  const values = { heading, media_id: media, position: Number(position), published: form.get("published") === "on" };
  const result = id ? await client.from("banners").update(values).eq("id", id).select("id").maybeSingle() :
    await client.from("banners").insert(values).select("id").single();
  redirect(path + (result.error || !result.data ? "?error=guardado" : "?ok=1"));
}
