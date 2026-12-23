import { redirect } from "next/navigation";
import { supabaseConfig } from "../../../../shared/supabase/config";
import { createManagementClient } from "../../../../shared/supabase/server";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { managementAccess } from "../access";
import { signIn } from "../actions";

export const dynamic = "force-dynamic";

export default async function ManagementSignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const client = await createManagementClient();
  if (await managementAccess(client) === "member") redirect("/gestion");
  const configured = Boolean(supabaseConfig());
  const message = error === "acceso" ? "No pudimos iniciar sesión. Verificá tus datos y tu acceso a gestión." :
    error === "servicio" || !configured ? "El acceso a gestión no está disponible en este momento." : undefined;

  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-7 px-6 py-12">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold">Ingresar a gestión</h1>
      </header>
      {message && <p role="alert" className="text-sm">{message}</p>}
      {configured && (
        <form action={signIn} className="grid gap-5">
          <label className="grid gap-2">Correo electrónico
            <Input name="email" type="email" autoComplete="username" maxLength={254} required />
          </label>
          <label className="grid gap-2">Contraseña
            <Input name="password" type="password" autoComplete="current-password" maxLength={1024} required />
          </label>
          <Button type="submit">Ingresar</Button>
        </form>
      )}
    </main>
  );
}
