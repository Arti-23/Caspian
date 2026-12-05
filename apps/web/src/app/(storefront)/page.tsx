import Image from "next/image";
import Link from "next/link";
import { loadPublicCatalog } from "../../shared/catalog/public-catalog";
import { catalogFilters } from "../../shared/catalog/public-filters";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { publicSiteOrigin } from "../../shared/catalog/seo";
import { ItemCarousel } from "./_components/item-carousel";
import { ProductTile } from "./_components/product-tile";

export async function generateMetadata() {
  const origin = publicSiteOrigin();
  const { theme } = await loadPublicStore();
  return { description: `Catálogo de ${theme.name}.`, alternates: { canonical: origin } };
}

export default async function HomePage() {
  const [{ theme, banners }, { entries, categories, unavailable }] = await Promise.all([
    loadPublicStore(), loadPublicCatalog(catalogFilters({})),
  ]);
  const [hero, ...collections] = banners;
  return (
    <main className="mx-auto grid max-w-7xl min-w-0 gap-10 px-4 pt-5 sm:gap-15 sm:px-8 sm:pt-8">
      <section className={hero
        ? "grid min-w-0 overflow-hidden rounded-overlay border border-border bg-card shadow-raised md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]"
        : "overflow-hidden rounded-overlay border border-border bg-card shadow-raised"}>
        <div className="grid min-w-0 content-center justify-items-start gap-5 bg-linear-to-br from-card to-accent-subtle p-6 sm:gap-7 sm:p-10 lg:p-14">
          <h1 className="theme-heading max-w-[15ch] text-4xl leading-[1.1] tracking-tight [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">
            {hero?.heading ?? theme.name}
          </h1>
          <Link href="/catalogo" className="ui-button inline-flex min-h-11 items-center gap-3 px-5 py-2.5">
            Explorar catálogo <span aria-hidden="true">→</span>
          </Link>
        </div>
        {hero && <div className="relative aspect-[4/3] min-w-0 bg-muted md:aspect-auto md:min-h-[26rem]">
          <Image src={"/media/" + hero.media_id} alt="" fill unoptimized preload
            sizes="(max-width: 767px) 95vw, (max-width: 1279px) 57vw, 730px" className="object-cover" />
        </div>}
      </section>

      {unavailable ? <p role="status" className="text-sm text-muted-foreground">El catálogo no está disponible en este momento.</p> : (
        <>
          {entries.length > 0 && <ItemCarousel title="Últimas incorporaciones">
            {entries.slice(0, 10).map((entry) => <ProductTile key={entry.id} entry={entry} carousel />)}
          </ItemCarousel>}
          {categories.length > 0 && (
            <section aria-labelledby="home-categories" className="grid gap-4 rounded-overlay border border-border bg-card p-5 sm:p-8">
              <h2 id="home-categories" className="theme-heading text-2xl sm:text-3xl">Explorá por categoría</h2>
              <ul className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <li key={category.slug}>
                    <Link href={"/catalogo?" + new URLSearchParams({ categoria: category.slug })}
                      className="ui-button inline-flex min-h-11 items-center gap-2 rounded-full! px-4 py-2" data-variant="secondary">
                      {category.name} <span aria-hidden="true">↗</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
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
    </main>
  );
}
