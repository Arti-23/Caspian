"use server";

import { createSupabaseServiceClient } from "../../../../shared/supabase/server";
import { requireManagementAccess } from "../access";

type Result = { message?: string; error?: boolean };

export async function createManagementAccount(_previous: Result, form: FormData): Promise<Result> {
  await requireManagementAccess();
  const rawEmail = form.get("email");
  const password = form.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || email.length > 254) {
    return { error: true, message: "Ingresá un correo válido." };
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return { error: true, message: "Ingresá una contraseña de al menos 8 caracteres. Si usás emojis o caracteres especiales, probá con una más corta." };
  }

  const admin = createSupabaseServiceClient();
  if (!admin) return { error: true, message: "La creación de cuentas no está disponible en este entorno." };
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { caspian_provision_management: true },
  });
  if (error || !data.user) {
    const duplicate = error?.code === "email_exists" || error?.code === "user_already_exists";
    return { error: true, message: duplicate ? "Ese correo ya pertenece a una cuenta." : "No pudimos crear la cuenta. Revisá los datos e intentá de nuevo." };
  }

  return { message: "Cuenta de Gestión creada." };
}
