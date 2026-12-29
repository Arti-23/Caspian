import { redirect } from "next/navigation";
import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { ManagementAccordionSection, ManagementFeedback, ManagementPage } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { BrandingForm } from "./branding-form";
import { ManagementAccountForm } from "./management-account-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ seccion?: string }> }) {
  const client = await requireManagementAccess();
  const { seccion } = await searchParams;
  if (seccion === "fotos-del-hero") redirect("/gestion/portada?seccion=fotos-del-hero#fotos-del-hero");
  const settings = await client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle();
  const theme = resolveStorefrontTheme({ ...settings.data?.branding, version: 1, name: settings.data?.display_name });

  return <ManagementPage title="Ajustes de tienda">
    <div className="grid min-w-0 gap-3">
      <ManagementAccordionSection title="Datos de la tienda" description="Editá el nombre, el logo y el WhatsApp que recibe los pedidos.">
        {settings.error ? <ManagementFeedback error="No pudimos cargar los datos de la tienda." /> :
          <BrandingForm theme={theme} currentLogo={settings.data?.logo_media_id ?? null}
            currentPhone={settings.data?.whatsapp_number ?? ""} />}
      </ManagementAccordionSection>
      <ManagementAccordionSection title="Cuentas de Gestión" description="Creá una cuenta para otra persona que administra la tienda.">
        <ManagementAccountForm />
      </ManagementAccordionSection>
    </div>
  </ManagementPage>;
}
