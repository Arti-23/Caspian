import { editableColors, fonts } from "../../../../shared/theme/presets";
import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { TextLink } from "../../../../shared/ui/text-link";
import { requireManagementAccess } from "../access";
import { saveBanner } from "./actions";
import { BrandingForm } from "./branding-form";

export const dynamic = "force-dynamic";

type ImageOption = { id: string; alt_text: string };
type Banner = { id: string; heading: string; media_id: string; position: number; published: boolean };

const labels = {
  background: "Fondo", selection: "Selección", primary: "Acción principal",
  "primary-hover": "Acción al pasar el puntero", "primary-active": "Acción al presionar",
};

function BannerForm({ images, banner }: { images: ImageOption[]; banner?: Banner }) {
  return (
    <form action={saveBanner} className="grid max-w-lg gap-3">
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <label className="grid gap-1">Título<Input name="heading" required maxLength={160} defaultValue={banner?.heading} /></label>
      <label className="grid gap-1">Imagen
        <select className="ui-field min-h-11 px-3 py-2" name="media" required defaultValue={banner?.media_id ?? ""}>
          <option value="">Elegí una imagen</option>
          {images.map((image, index) => <option key={image.id} value={image.id}>{image.alt_text || "Imagen " + (index + 1)}</option>)}
        </select>
      </label>
      <label className="grid gap-1">Posición<Input name="position" type="number" min={0} max={999999} defaultValue={banner?.position ?? 0} /></label>
      <label className="flex min-h-11 items-center gap-2"><input name="published" type="checkbox" defaultChecked={banner?.published} />Publicado</label>
      <Button type="submit">{banner ? "Guardar banner" : "Crear banner"}</Button>
    </form>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const client = await requireManagementAccess();
  const [params, settings, banners, images] = await Promise.all([
    searchParams, client.from("store_settings").select("display_name,whatsapp_number,logo_media_id,branding").eq("id", true).maybeSingle(),
    client.from("banners").select("id,heading,media_id,position,published").order("position").order("id"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at"),
  ]);
  const theme = resolveStorefrontTheme({ ...settings.data?.branding, version: 1, name: settings.data?.display_name });
  const imageOptions = new Map((images.data ?? []).map((image) => [image.id, image]));
  const selectedImages = [settings.data?.logo_media_id, ...(banners.data ?? []).map((banner) => banner.media_id)];
  for (const id of selectedImages) {
    if (id && !imageOptions.has(id)) imageOptions.set(id, { id, alt_text: "Imagen actual" });
  }
  const availableImages = [...imageOptions.values()];
  return (
    <main className="mx-auto grid max-w-4xl gap-7 px-6 py-10">
      <header className="grid gap-3"><TextLink href="/gestion">Volver a gestión</TextLink><h1 className="text-3xl font-semibold">Ajustes de tienda</h1></header>
      {params.ok && <p role="status">Cambios guardados.</p>}
      {params.error && <p role="alert">{params.error === "contraste" ? "Los colores elegidos no alcanzan el contraste requerido." :
        params.error === "datos" ? "Revisá el nombre, el número y la imagen seleccionada." : "No pudimos guardar los cambios."}</p>}
      {settings.error || banners.error || images.error ? <p role="alert">No pudimos cargar los ajustes.</p> : (
        <>
          <BrandingForm>
            <label className="grid gap-1">Nombre de la tienda<Input name="name" defaultValue={theme.name} required maxLength={80} /></label>
            <label className="grid gap-1">WhatsApp con código de país
              <Input name="whatsapp" inputMode="tel" defaultValue={settings.data?.whatsapp_number ?? ""}
                pattern="[1-9][0-9]{7,14}" />
            </label>
            <label className="grid gap-1">Logo
              <select className="ui-field min-h-11 px-3 py-2" name="logo" defaultValue={settings.data?.logo_media_id ?? ""}>
                <option value="">Predeterminado</option>
                {availableImages.map((image, index) => <option key={image.id} value={image.id}>{image.alt_text || "Imagen " + (index + 1)}</option>)}
              </select>
            </label>
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="font-semibold">Tipografía</legend>
              {(["displayFont", "bodyFont"] as const).map((key) => (
                <label key={key} className="grid gap-1">{key === "displayFont" ? "Títulos" : "Texto"}
                  <select className="ui-field min-h-11 px-3 py-2" name={key} defaultValue={theme[key]}>
                    {Object.keys(fonts).map((font) => <option key={font} value={font}>{font}</option>)}
                  </select>
                </label>
              ))}
            </fieldset>
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="font-semibold">Colores</legend>
              {editableColors.map((color) => <label key={color} className="grid gap-1">{labels[color]}
                <Input type="color" name={color} defaultValue={theme.palette[color]} />
              </label>)}
            </fieldset>
          </BrandingForm>
          <section className="grid gap-3">
            <h2 className="text-xl font-semibold">Banners</h2>
            <details><summary className="min-h-11">Nuevo banner</summary><BannerForm images={availableImages} /></details>
            {banners.data.map((banner) => <details key={banner.id}>
              <summary className="min-h-11">{banner.heading} · {banner.published ? "Publicado" : "Borrador"}</summary>
              <BannerForm images={availableImages} banner={banner} />
            </details>)}
          </section>
        </>
      )}
    </main>
  );
}
