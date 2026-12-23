import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { Input } from "../../../../shared/ui/input";
import { StatusBadge } from "../../../../shared/ui/status-badge";
import { TextLink } from "../../../../shared/ui/text-link";
import { ManagementDisclosure, ManagementFeedback, ManagementPage, ManagementSection } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { BannerForm } from "./banner-form";
import { BrandingForm } from "./branding-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const client = await requireManagementAccess();
  const [params, settings, banners, images] = await Promise.all([
    searchParams, client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,description,media_id,position,published").order("position").order("id"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at"),
  ]);
  const theme = resolveStorefrontTheme({ ...settings.data?.branding, version: 1, name: settings.data?.display_name });
  const availableImages = images.data ?? [];
  return (
    <ManagementPage title="Ajustes de tienda" actions={<TextLink href="/gestion/ajustes/portada" className="text-sm">Configurar portada</TextLink>}>
      <ManagementFeedback success={Boolean(params.ok) && "Cambios guardados."}
        error={Boolean(params.error) && (params.error === "datos" ? "Revisá los datos y la imagen del formulario." : "No pudimos guardar los cambios.")} />
      {settings.error || banners.error || images.error ? <ManagementFeedback error="No pudimos cargar los ajustes." /> : (
        <>
          <ManagementSection title="Datos de la tienda">
            <BrandingForm key={settings.data?.logo_media_id ?? "default"} theme={theme} currentLogo={settings.data?.logo_media_id ?? null}>
              <label className="grid gap-1">Nombre de la tienda<Input name="name" defaultValue={theme.name} required maxLength={80} /></label>
              <label className="grid gap-1">WhatsApp con código de país
                <Input name="whatsapp" inputMode="tel" defaultValue={settings.data?.whatsapp_number ?? ""}
                  pattern="[1-9][0-9]{7,14}" />
              </label>
            </BrandingForm>
          </ManagementSection>
          <ManagementSection title="Banners" description="El primer banner publicado por posición se usa como imagen principal de portada.">
            <ManagementDisclosure label="Nuevo banner"><BannerForm key={banners.data.length} images={availableImages} /></ManagementDisclosure>
            {banners.data.map((banner) => <ManagementDisclosure key={banner.id} label={banner.heading}
              status={<StatusBadge tone={banner.published ? "success" : "neutral"}>{banner.published ? "Publicado" : "Borrador"}</StatusBadge>}>
              <BannerForm key={banner.media_id} images={availableImages} banner={banner} />
            </ManagementDisclosure>)}
          </ManagementSection>
        </>
      )}
    </ManagementPage>
  );
}
