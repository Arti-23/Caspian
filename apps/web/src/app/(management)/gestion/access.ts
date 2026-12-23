import "server-only";

import { redirect } from "next/navigation";
import { createManagementClient } from "../../../shared/supabase/server";

export async function managementAccess(client: Awaited<ReturnType<typeof createManagementClient>>) {
  if (!client) return "unavailable";
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return "anonymous";
  const membership = await client.from("management_members")
    .select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (membership.error) return "unavailable";
  return membership.data ? "member" : "non-member";
}

export async function requireManagementAccess() {
  const client = await createManagementClient();
  const access = await managementAccess(client);
  if (access === "member" && client) return client;
  redirect(access === "unavailable" ? "/gestion/ingresar?error=servicio" :
    access === "non-member" ? "/gestion/ingresar?error=acceso" : "/gestion/ingresar");
}
