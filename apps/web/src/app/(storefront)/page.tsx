import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { loadHomepageSections } from "../../shared/catalog/public-catalog";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { publicSiteOrigin } from "../../shared/catalog/seo";
import { ItemCarousel } from "./_components/item-carousel";
import { ProductTile } from "./_components/product-tile";
import { StorefrontHero } from "./_components/storefront-hero";

export async function generateMetadata() {
  const origin = publicSiteOrigin();
  const { theme } = await loadPublicStore();
  return { description: `Catálogo de ${theme.name}.`, alternates: { canonical: origin } };
}

async function HomeCatalog({ content }: { content: ReturnType<typeof loadHomepageSections> }) {
  const { categories, products, unavailable } = await content;
  return (
    <>
      {categories.length > 0 && (
        <section aria-labelledby="home-categories" className="grid min-w-0 gap-4 sm:gap-5">
          <h2 id="home-categories" className="theme-heading text-3xl sm:text-4xl">Explorá por categoría</h2>
          <ul className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.slug} className="min-w-0">
                <Link href={"/catalogo?" + new URLSearchParams({ categoria: category.slug })}
                  className="group grid h-full overflow-hidden rounded-card border border-border bg-card shadow-raised hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    <Image src={"/media/" + category.image.id} alt={category.image.alt_text} fill unoptimized
                      sizes="(max-width: 639px) 48vw, (max-width: 1023px) 33vw, 300px"
                      className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]" />
                  </div>
                  <h3 className="theme-heading flex items-center justify-between gap-2 p-3 text-base [overflow-wrap:anywhere] sm:p-5 sm:text-xl">
                    {category.name} <span aria-hidden="true">↗</span>
                  </h3>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {products.length > 0 && (
        <section aria-labelledby="home-featured" className="grid min-w-0 gap-4 sm:gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 id="home-featured" className="theme-heading text-3xl sm:text-4xl">Productos destacados</h2>
            <Link href="/catalogo" className="ui-link inline-flex min-h-11 items-center text-sm font-semibold">Ver todo el catálogo</Link>
          </div>
          <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((entry) => (
              <li key={entry.id} className="min-w-0"><ProductTile entry={entry} heading="h3" /></li>
            ))}
          </ul>
        </section>
      )}
      {unavailable && <p role="status" className="text-sm text-muted-foreground">Parte del catálogo no está disponible en este momento.</p>}
    </>
  );
}

export default async function HomePage() {
  const content = loadHomepageSections();
  const { theme, banners, bannersUnavailable } = await loadPublicStore();
  const [hero, ...collections] = banners;
  return (
    <main className="mx-auto grid max-w-7xl min-w-0 gap-10 px-4 pt-5 sm:gap-15 sm:px-8 sm:pt-8">
      <StorefrontHero heading={hero?.heading ?? theme.name} description={hero?.description} imageId={hero?.media_id} />
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Cargando el catálogo…</p>}>
        <HomeCatalog content={content} />
        {bannersUnavailable && <p role="status" className="text-sm text-muted-foreground">Las imágenes de portada no están disponibles.</p>}
        {collections.length > 0 && <ItemCarousel title="Colecciones" wide>
          {collections.map((banner) => (
            <article key={banner.id} className="overflow-hidden rounded-card border border-border bg-card">
              <div className="relative aspect-video bg-muted">
                <Image src={"/media/" + banner.media_id} alt="" fill unoptimized
                  sizes="(max-width: 639px) 85vw, 48vw" className="object-cover" />
              </div>
              <h3 className="theme-heading p-4 text-xl [overflow-wrap:anywhere] sm:p-5">{banner.heading}</h3>
            </article>
          ))}
        </ItemCarousel>}
      </Suspense>
    </main>
  );
}
