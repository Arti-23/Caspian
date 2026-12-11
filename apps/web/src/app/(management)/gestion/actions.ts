"use server";

import { redirect } from "next/navigation";
import { createManagementClient } from "../../../shared/supabase/server";
import { managementAccess } from "./access";

export async function signIn(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string" ||
    !email.trim() || !password || email.length > 254 || password.length > 1024) {
    redirect("/gestion/ingresar?error=acceso");
  }
  const client = await createManagementClient(true);
  if (!client) redirect("/gestion/ingresar?error=servicio");
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) redirect("/gestion/ingresar?error=acceso");
  const access = await managementAccess(client);
  if (access !== "member") {
    await client.auth.signOut({ scope: "local" });
    redirect(access === "unavailable" ? "/gestion/ingresar?error=servicio" : "/gestion/ingresar?error=acceso");
  }
  redirect("/gestion");
}

export async function signOut() {
  const client = await createManagementClient(true);
  if (!client) redirect("/gestion/ingresar?error=servicio");
  const { error } = await client.auth.signOut({ scope: "local" });
  redirect(error ? "/gestion?error=salida" : "/gestion/ingresar");
}
