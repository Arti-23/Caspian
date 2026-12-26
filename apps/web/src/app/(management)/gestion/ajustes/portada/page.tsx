import { ManagementPage } from "../../../_components/management-page";
import { requireManagementAccess } from "../../access";
import { HomepageSections } from "./homepage-sections";

export const dynamic = "force-dynamic";

export default async function HomepageSettings() {
  const client = await requireManagementAccess();
  return <ManagementPage title="Contenido de portada" back={{ href: "/gestion/ajustes", label: "Volver a Ajustes" }}
    description="Elegí qué elementos publicados aparecen en Inicio. Probá el orden en la vista previa y guardá cada bloque cuando esté listo.">
    <HomepageSections client={client} />
  </ManagementPage>;
}
