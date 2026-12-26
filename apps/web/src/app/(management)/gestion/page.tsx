import Link from "next/link";
import { ManagementIcon } from "../_components/management-icon";
import { ManagementFeedback, ManagementPage } from "../_components/management-page";
import { requireManagementAccess } from "./access";

const shortcuts = [
  { title: "Productos", description: "Editá fichas, fotos, precios y estados.", href: "/gestion/catalogo", icon: "product" },
  { title: "Categorías", description: "Creá y editá las categorías del catálogo.", href: "/gestion/categorias", icon: "category" },
  { title: "Fotos del hero", description: "Cambiá las fotos del bloque superior de Inicio.", href: "/gestion/ajustes?seccion=fotos-del-hero#fotos-del-hero", icon: "image" },
  { title: "Promociones", description: "Gestioná descuentos por producto o categoría.", href: "/gestion/promociones", icon: "promotion" },
  { title: "Ajustes de tienda", description: "Cambiá el nombre, el logo y el WhatsApp.", href: "/gestion/ajustes", icon: "settings" },
] as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export const dynamic = "force-dynamic";

export default async function ManagementHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireManagementAccess();
  const { error } = await searchParams;
  return (
    <ManagementPage title="Inicio">
      <ManagementFeedback error={error === "salida" && "No pudimos cerrar la sesión. Volvé a intentarlo."} />
      <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <Link href="/gestion/catalogo/productos/nuevo"
          className={`group relative isolate flex min-h-40 flex-col justify-between gap-5 overflow-hidden rounded-card border border-primary bg-primary p-5 text-primary-foreground transition-colors hover:bg-primary-hover sm:p-6 ${focus}`}>
          <div aria-hidden="true" className="pointer-events-none absolute -end-8 -top-14 -z-10 size-56 rounded-full border border-current opacity-20 sm:end-1" />
          <span className="grid size-11 place-items-center rounded-control bg-primary-foreground/15"><ManagementIcon name="plus" /></span>
          <div className="flex items-end justify-between gap-4">
            <div className="grid gap-1">
              <h2 className="text-xl font-semibold sm:text-2xl">Nuevo producto</h2>
              <p className="max-w-72 text-sm">Cargá las fotos, el precio y las variantes de una nueva ficha.</p>
            </div>
            <ManagementIcon name="arrow" className="mb-1 motion-safe:transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
        <Link href="/gestion/ajustes/portada"
          className={`group flex min-h-40 flex-col justify-between gap-5 rounded-card border border-border bg-accent-subtle p-5 text-accent-subtle-foreground transition-colors hover:border-primary sm:p-6 ${focus}`}>
          <span className="grid size-11 place-items-center rounded-control bg-background"><ManagementIcon name="layout" /></span>
          <div className="flex items-end justify-between gap-4">
            <div className="grid gap-1">
              <h2 className="text-xl font-semibold sm:text-2xl">Contenido de portada</h2>
              <p className="max-w-72 text-sm">Elegí y ordená las categorías y los productos destacados.</p>
            </div>
            <ManagementIcon name="arrow" className="mb-1 motion-safe:transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </div>
      <nav aria-labelledby="gestion-accesos" className="grid gap-3">
        <h2 id="gestion-accesos" className="text-lg font-semibold">Administrar tienda</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map(({ title, description, href, icon }) => (
            <li key={href} className="min-w-0">
              <Link href={href} className={`group flex h-full min-h-24 items-center gap-3 rounded-card border border-border bg-card p-4 text-card-foreground transition-colors hover:border-primary hover:bg-muted ${focus}`}>
                <span className="grid size-11 shrink-0 place-items-center rounded-control bg-accent-subtle text-accent-subtle-foreground">
                  <ManagementIcon name={icon} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
                </div>
                <ManagementIcon name="chevron" className="size-4! text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </ManagementPage>
  );
}
