"use server";

import { revalidatePath } from "next/cache";
import { storefrontTheme } from "../../../../store-config";
import { parseHeroCopy, type HeroCopy } from "../../../../shared/catalog/hero-copy";
import { parseHomepageTitle } from "../../../../shared/catalog/homepage-titles";
import { uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

export type HomepageTitleSave = { message?: string; error?: boolean };

type HeroSave = HomepageTitleSave & { saved: HeroCopy };

export async function saveHeroCopy(previous: HeroSave, form: FormData): Promise<HeroSave> {
  const client = await requireManagementAccess();
  const copy = parseHeroCopy(Object.fromEntries(form));
  if (!copy) return { saved: previous.saved, error: true, message: "Revisá el título, el botón y la extensión de los textos." };
  const values = { home_hero_copy: copy };
  const saved = await client.from("store_settings").update(values).eq("id", true).select("id").maybeSingle();
  const failure = { saved: previous.saved, error: true, message: "No pudimos guardar los textos del hero." };
  if (saved.error) return failure;
  if (!saved.data) {
    const { error } = await client.from("store_settings").insert({ id: true, display_name: storefrontTheme.name, ...values });
    if (error) return failure;
  }
  revalidatePath("/");
  revalidatePath("/gestion/portada");
  return { saved: copy, message: "Textos del hero guardados." };
}

export async function saveHomepageTitle(_previous: HomepageTitleSave, form: FormData): Promise<HomepageTitleSave> {
  const client = await requireManagementAccess();
  const kind = form.get("kind");
  const title = parseHomepageTitle(form.get("title"));
  if (!title || (kind !== "category" && kind !== "product")) {
    return { error: true, message: "Escribí un título de hasta 80 caracteres." };
  }
  const values = kind === "category" ? { home_categories_title: title } : { home_featured_title: title };
  const saved = await client.from("store_settings").update(values).eq("id", true).select("id").maybeSingle();
  const failure = { error: true, message: "No pudimos guardar el título." };
  if (saved.error) return failure;
  if (!saved.data) {
    const { error } = await client.from("store_settings").insert({ id: true, display_name: storefrontTheme.name, ...values });
    if (error) return failure;
  }
  revalidatePath("/");
  revalidatePath("/gestion/portada");
  return { message: "Título guardado en la portada." };
}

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

export type Banner = { id: string; heading: string; description: string | null; media_id: string; published: boolean };
export type BannerSave = { snapshot: Banner[]; message?: string; error?: boolean };

export async function saveBanners(previous: BannerSave, form: FormData): Promise<BannerSave> {
  const client = await requireManagementAccess();
  const invalid = { snapshot: previous.snapshot, error: true, message: "Cada banner necesita un título y una imagen válida." };
  let payload: unknown;
  let removed: unknown;
  try {
    payload = JSON.parse(String(form.get("banners") ?? ""));
    removed = JSON.parse(String(form.get("removed") ?? ""));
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
