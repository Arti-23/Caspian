import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { Input } from "../../../../shared/ui/input";
import { TextLink } from "../../../../shared/ui/text-link";
import { requireManagementAccess } from "../access";
import { BannerForm } from "./banner-form";
import { BrandingForm } from "./branding-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const client = await requireManagementAccess();
  const [params, settings, banners, images] = await Promise.all([
    searchParams, client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,media_id,position,published").order("position").order("id"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at"),
  ]);
  const theme = resolveStorefrontTheme({ ...settings.data?.branding, version: 1, name: settings.data?.display_name });
  const imageOptions = new Map((images.data ?? []).map((image) => [image.id, image]));
  const selectedImages = (banners.data ?? []).map((banner) => banner.media_id);
  for (const id of selectedImages) {
    if (id && !imageOptions.has(id)) imageOptions.set(id, { id, alt_text: "Imagen actual" });
  }
  const availableImages = [...imageOptions.values()];
  return (
    <main className="mx-auto grid max-w-4xl gap-7 px-6 py-10">
      <header className="grid gap-3"><TextLink href="/gestion">Volver a gestión</TextLink><h1 className="text-3xl font-semibold">Ajustes de tienda</h1></header>
      {params.ok && <p role="status">Cambios guardados.</p>}
      {params.error && <p role="alert">{params.error === "datos" ? "Revisá los datos y la imagen del formulario." :
        "No pudimos guardar los cambios."}</p>}
      {settings.error || banners.error || images.error ? <p role="alert">No pudimos cargar los ajustes.</p> : (
        <>
          <BrandingForm key={settings.data?.logo_media_id ?? "default"} theme={theme} currentLogo={settings.data?.logo_media_id ?? null}>
            <label className="grid gap-1">Nombre de la tienda<Input name="name" defaultValue={theme.name} required maxLength={80} /></label>
            <label className="grid gap-1">WhatsApp con código de país
              <Input name="whatsapp" inputMode="tel" defaultValue={settings.data?.whatsapp_number ?? ""}
                pattern="[1-9][0-9]{7,14}" />
            </label>
          </BrandingForm>
          <section className="grid gap-3">
            <h2 className="text-xl font-semibold">Banners</h2>
            <details><summary className="min-h-11">Nuevo banner</summary><BannerForm key={banners.data.length} images={availableImages} /></details>
            {banners.data.map((banner) => <details key={banner.id}>
              <summary className="min-h-11">{banner.heading} · {banner.published ? "Publicado" : "Borrador"}</summary>
              <BannerForm key={banner.media_id} images={availableImages} banner={banner} />
            </details>)}
          </section>
        </>
      )}
    </main>
  );
}
