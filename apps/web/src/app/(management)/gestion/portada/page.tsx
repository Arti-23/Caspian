import { loadPublicStore } from "../../../../shared/catalog/public-store";
import { ManagementAccordionSection, ManagementFeedback, ManagementPage } from "../../_components/management-page";
import { requireManagementAccess } from "../access";
import { BannerSettings } from "./banner-settings";
import { HomepageSections } from "./homepage-sections";

export const dynamic = "force-dynamic";

export default async function HomepageSettings({ searchParams }: { searchParams: Promise<{ seccion?: string }> }) {
  const client = await requireManagementAccess();
  const [{ seccion }, banners, images, { theme, heroCopy, homepageTitles, homepageTitlesUnavailable }] = await Promise.all([
    searchParams,
    client.from("banners").select("id,heading,description,media_id,published").order("position").order("id"),
    client.from("media_assets").select("id,alt_text").eq("kind", "image").eq("deleting", false).order("created_at", { ascending: false }),
    loadPublicStore(),
  ]);
  return <ManagementPage title="Portada" back={{ href: "/gestion", label: "Volver a Gestión" }}
    description="Editá lo que se ve al entrar a la tienda y revisá cada bloque antes de guardar.">
    <div className="grid min-w-0 gap-3">
      <ManagementAccordionSection id="fotos-del-hero" title="Hero de Inicio" initiallyOpen={!seccion || seccion === "fotos-del-hero"}
        description={theme.logo === "caspian" ? "Editá los textos y ordená las cuatro fotos iniciales del collage." : "El título y la descripción se toman de la primera foto."}>
        {banners.data && images.data ? <BannerSettings initialCopy={heroCopy} initial={banners.data} images={images.data} theme={theme} /> :
          <ManagementFeedback error="No pudimos cargar el hero." />}
      </ManagementAccordionSection>
      <HomepageSections client={client} theme={theme} images={images.data}
        titles={homepageTitles} titlesUnavailable={homepageTitlesUnavailable} />
    </div>
  </ManagementPage>;
}
