"use server";

import { redirect } from "next/navigation";
import { uuidPattern } from "../../../../../shared/catalog/management-form";
import { requireManagementAccess } from "../../access";

const path = "/gestion/ajustes/portada";

export async function saveHomePlacement(form: FormData) {
  const client = await requireManagementAccess();
  const id = form.get("id");
  const kind = form.get("kind");
  const order = form.get("position");
  if (typeof id !== "string" || !uuidPattern.test(id) || (kind !== "category" && kind !== "product") ||
    typeof order !== "string" || (order !== "" && !/^\d{1,6}$/u.test(order))) redirect(path + "?error=datos");

  const position = order === "" ? null : Number(order);
  const image = form.get("media");
  if (kind === "category" && (typeof image !== "string" || (image !== "" && !uuidPattern.test(image)) ||
    (image === "" && position !== null))) redirect(path + "?error=datos");

  const response = kind === "category"
    ? await client.from("categories").update({ home_position: position, home_media_id: position === null ? null : image }).eq("id", id).select("id").maybeSingle()
    : await client.from("products").update({ home_position: position }).eq("id", id).select("id").maybeSingle();
  redirect(path + (response.error || !response.data ? "?error=guardado" : "?ok=1"));
}
