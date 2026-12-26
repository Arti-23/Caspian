import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { ManagementAccordionSection, ManagementFeedback, ManagementPage } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { BannerSettings } from "./banner-settings";
import { BrandingForm } from "./branding-form";
import { ManagementAccountForm } from "./management-account-form";
import { HomepageSections } from "./portada/homepage-sections";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ seccion?: string }> }) {
  const client = await requireManagementAccess();
  const [settings, banners, images, { seccion }] = await Promise.all([
    client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,description,media_id,published").order("position").order("id"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at"),
    searchParams,
  ]);
  const theme = resolveStorefrontTheme({ ...settings.data?.branding, version: 1, name: settings.data?.display_name });

  return <ManagementPage title="Ajustes de tienda">
    <div className="grid min-w-0 gap-3">
      <ManagementAccordionSection title="Datos de la tienda" description="Editá el nombre, el logo y el WhatsApp que recibe los pedidos.">
        {settings.error ? <ManagementFeedback error="No pudimos cargar los datos de la tienda." /> :
          <BrandingForm theme={theme} currentLogo={settings.data?.logo_media_id ?? null}
            currentPhone={settings.data?.whatsapp_number ?? ""} />}
      </ManagementAccordionSection>
      <ManagementAccordionSection id="fotos-del-hero" title="Fotos del hero" initiallyOpen={seccion === "fotos-del-hero"}
        description="Ordená hasta cuatro fotos del collage de Inicio. El título y la descripción se toman de la primera.">
        {banners.data && images.data ? <BannerSettings initial={banners.data} images={images.data} theme={theme} /> :
          <ManagementFeedback error="No pudimos cargar los banners." />}
      </ManagementAccordionSection>
      <HomepageSections client={client} />
      <ManagementAccordionSection title="Cuentas de Gestión" description="Creá una cuenta para otra persona que administra la tienda.">
        <ManagementAccountForm />
      </ManagementAccordionSection>
    </div>
  </ManagementPage>;
}
