"use server";

import { redirect } from "next/navigation";
import { uuidPattern } from "../../../../shared/catalog/management-form";
import { editableColors, caspianTheme } from "../../../../shared/theme/presets";
import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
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
  const brand = {
    version: 1, displayFont: text(form, "displayFont"), bodyFont: text(form, "bodyFont"),
    colors: Object.fromEntries(editableColors.map((color) => [color, text(form, color)])),
  };
  if (!name || name.length > 80 || (phone && !/^[1-9][0-9]{7,14}$/u.test(phone)) ||
    (logo && !await activeImage(client, logo))) redirect(path + "?error=datos");
  if (resolveStorefrontTheme({ ...brand, name }) === caspianTheme) redirect(path + "?error=contraste");
  const { error } = await client.from("store_settings").upsert({
    id: true, display_name: name, whatsapp_number: phone || null, logo_media_id: logo || null, branding: brand,
  });
  redirect(path + (error ? "?error=guardado" : "?ok=1"));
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
