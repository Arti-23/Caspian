import { redirect } from "next/navigation";
import { requireManagementAccess } from "../access";

export default async function FormerMediaPage() {
  await requireManagementAccess();
  redirect("/gestion/catalogo");
}
