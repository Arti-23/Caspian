"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { priceCents, uuidPattern } from "../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../access";

const path = "/gestion/promociones";

export async function savePromotion(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const name = form.get("name");
  const target = form.get("target");
  const kind = form.get("kind");
  const input = form.get("value");
  if ((id !== null && (typeof id !== "string" || !uuidPattern.test(id))) ||
    typeof name !== "string" || !name.trim() || name.length > 160 || typeof target !== "string" ||
    (kind !== "percentage" && kind !== "fixed_amount") || typeof input !== "string") {
    redirect(path + "?error=datos");
  }
  const [scope, targetId, extra] = target.split(":");
  const amount = kind === "percentage" && /^\d{1,3}$/u.test(input.trim()) ? Number(input.trim())
    : kind === "fixed_amount" ? priceCents(input.trim()) : undefined;
  if ((scope !== "product" && scope !== "category") || !targetId || !uuidPattern.test(targetId) || extra !== undefined ||
    amount === undefined || amount <= 0 || (kind === "percentage" && amount > 100)) redirect(path + "?error=datos");
  const values = {
    name: name.trim(), product_id: scope === "product" ? targetId : null, category_id: scope === "category" ? targetId : null,
    discount_kind: kind, discount_value: amount, active: form.get("active") === "on",
  };
  const result = id ? await client.from("promotions").update(values).eq("id", id).select("id").maybeSingle() :
    await client.from("promotions").insert(values).select("id").single();
  redirect(path + (result.error || !result.data ? "?error=guardado" : "?ok=1"));
}

export async function deletePromotion(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  if (typeof id !== "string" || !uuidPattern.test(id)) redirect(path + "?error=borrado");
  const { data, error } = await client.from("promotions").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) redirect(path + "?error=borrado");
  revalidatePath(path);
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/catalogo/[slug]", "page");
  redirect(path + "?ok=borrado", RedirectType.replace);
}
