import { Button } from "../../../shared/ui/button";
import { TextLink } from "../../../shared/ui/text-link";
import { requireManagementAccess } from "./access";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export default async function ManagementHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireManagementAccess();
  const { error } = await searchParams;
  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">Store Management</h1>
        <form action={signOut}>
          <Button type="submit" variant="secondary">Cerrar sesión</Button>
        </form>
      </header>
      <TextLink href="/gestion/archivos">Archivos</TextLink>
      <TextLink href="/gestion/catalogo">Catálogo</TextLink>
      <TextLink href="/gestion/promociones">Promociones</TextLink>
      <TextLink href="/gestion/ajustes">Ajustes</TextLink>
      {error === "salida" && <p role="alert">No pudimos cerrar la sesión. Volvé a intentarlo.</p>}
    </main>
  );
}
