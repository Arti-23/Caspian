import Image from "next/image";
import { BrandLogo } from "../../shared/ui/brand-logo";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { TextLink } from "../../shared/ui/text-link";
import { publicSiteOrigin } from "../../shared/catalog/seo";

export async function generateMetadata() {
  const origin = publicSiteOrigin();
  const { theme } = await loadPublicStore();
  return { description: `Catálogo de ${theme.name}.`, alternates: { canonical: origin } };
}

export default async function HomePage() {
  const { theme, logoId, banners } = await loadPublicStore();
  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-4">
        {logoId ? <Image src={"/media/" + logoId} width={128} height={128} unoptimized alt="" className="h-auto w-32" /> :
          <BrandLogo logo={theme.logo} alt="" />}
        <div className="grid min-w-0 flex-1 gap-2">
          <h1 className="theme-heading [overflow-wrap:anywhere] text-3xl sm:text-4xl">{theme.name}</h1>
          <nav aria-label="Tienda" className="flex flex-wrap gap-x-4">
            <TextLink href="/catalogo" className="inline-flex min-h-11 items-center">Ver catálogo</TextLink>
            <TextLink href="/carrito" className="inline-flex min-h-11 items-center">Carrito</TextLink>
          </nav>
        </div>
      </header>
      {banners.length > 0 && (
        <div className={banners.length > 1 ? "grid gap-8 md:grid-cols-2" : "grid gap-8"}>
          {banners.map((banner) => (
            <section key={banner.id} className="grid min-w-0 content-start gap-3">
              <h2 className="theme-heading [overflow-wrap:anywhere] text-2xl">{banner.heading}</h2>
              <div className="relative aspect-video">
                <Image src={"/media/" + banner.media_id} alt="" fill unoptimized
                  sizes={banners.length > 1 ? "(max-width: 767px) 100vw, 50vw" : "(max-width: 1152px) 100vw, 1104px"}
                  className="rounded-card object-contain" />
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
