import { Card } from "../../../shared/ui/card";
import { TextLink } from "../../../shared/ui/text-link";
import { ManagementFeedback, ManagementPage } from "../_components/management-page";
import { requireManagementAccess } from "./access";

const shortcuts = [
  { title: "Productos", description: "Creá una ficha con precio, variantes e imágenes.", action: "Nuevo producto", href: "/gestion/catalogo/productos/nuevo" },
  { title: "Archivos", description: "Administrá las imágenes y los videos de la tienda.", action: "Abrir biblioteca", href: "/gestion/archivos" },
  { title: "Promociones", description: "Editá descuentos por producto o categoría.", action: "Ver promociones", href: "/gestion/promociones" },
  { title: "Portada", description: "Elegí las categorías y productos destacados.", action: "Configurar portada", href: "/gestion/ajustes/portada" },
];

export const dynamic = "force-dynamic";

export default async function ManagementHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireManagementAccess();
  const { error } = await searchParams;
  return (
    <ManagementPage title="Inicio">
      <ManagementFeedback error={error === "salida" && "No pudimos cerrar la sesión. Volvé a intentarlo."} />
      <div className="grid gap-4 sm:grid-cols-2">
        {shortcuts.map(({ title, description, action, href }) => <Card key={href} className="grid content-start gap-2">
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
          <TextLink href={href} className="w-fit text-sm">{action}</TextLink>
        </Card>)}
      </div>
    </ManagementPage>
  );
}
