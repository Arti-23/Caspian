import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { TextLink } from "../../../../shared/ui/text-link";
import { ManagementFeedback, ManagementPage, ManagementSection } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { BannerSettings } from "./banner-settings";
import { BrandingForm } from "./branding-form";
import { ManagementAccountForm } from "./management-account-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const client = await requireManagementAccess();
  const [settings, banners, images] = await Promise.all([
    client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,description,media_id,published").order("position").order("id"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at"),
  ]);
  const theme = resolveStorefrontTheme({ ...settings.data?.branding, version: 1, name: settings.data?.display_name });

  return <ManagementPage title="Ajustes de tienda"
    actions={<TextLink href="/gestion/ajustes/portada" className="text-sm">Configurar portada</TextLink>}>
    <ManagementSection title="Datos de la tienda" description="Editá el nombre, el logo y el WhatsApp que recibe los pedidos.">
      {settings.error ? <ManagementFeedback error="No pudimos cargar los datos de la tienda." /> :
        <BrandingForm theme={theme} currentLogo={settings.data?.logo_media_id ?? null}
          currentPhone={settings.data?.whatsapp_number ?? ""} />}
    </ManagementSection>
    <ManagementSection title="Cuentas de Gestión" description="Creá una cuenta para otra persona que administra la tienda.">
      <ManagementAccountForm />
    </ManagementSection>
    <ManagementSection id="fotos-del-hero" title="Fotos del hero"
      description="Ordená hasta cuatro fotos del collage de Inicio con el tirador o las flechas. El título y la descripción se toman de la primera.">
      {banners.data && images.data ? <BannerSettings initial={banners.data} images={images.data} theme={theme} /> :
        <ManagementFeedback error="No pudimos cargar los banners." />}
    </ManagementSection>
  </ManagementPage>;
}
