import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { loadHomepageSections } from "../../shared/catalog/public-catalog";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { publicSiteOrigin } from "../../shared/catalog/seo";
import { storefrontMediaPath } from "../../shared/catalog/storefront-products";
import { CategoryAccordion } from "./_components/category-accordion";
import { ItemCarousel } from "./_components/item-carousel";
import { ProductGrid } from "./_components/product-tile";
import { StorefrontHero } from "./_components/storefront-hero";
import { Icon } from "./_components/storefront-icons";
import s from "./_components/storefront.module.css";

export async function generateMetadata() {
  const origin = publicSiteOrigin();
  const { theme } = await loadPublicStore();
  return { description: `Catálogo de ${theme.name}.`, alternates: { canonical: origin } };
}

const categoryText: Readonly<Record<string, string>> = {
  cartucheras: "Para lápices y pequeñas ideas.",
  neceseres: "Para tener tus esenciales a mano.",
  bolsas: "Para el mercado y las vueltas de todos los días.",
};

async function HomeCatalog({ content, caspian }: { content: ReturnType<typeof loadHomepageSections>; caspian: boolean }) {
  const { categories, products, unavailable } = await content;
  return <>
    <CategoryAccordion categories={categories.map((category, order) => ({
      id: category.slug, title: category.name, order,
      description: caspian ? categoryText[category.slug] : undefined,
      image: { src: storefrontMediaPath(category.image), alt: category.image.alt_text },
      href: "/catalogo?" + new URLSearchParams({ categoria: category.slug }),
    }))} />
    {products.length > 0 && <section aria-labelledby="home-featured" className={s.featured}>
      <div className={s.sectionHead}>
        <h2 id="home-featured">Los destacados</h2>
        <Link href="/catalogo">Ver todo <Icon name="arrow" /></Link>
      </div>
      <ProductGrid entries={products} featured />
    </section>}
    {unavailable && <p role="status" className="text-sm text-muted-foreground">Parte del catálogo no está disponible en este momento.</p>}
  </>;
}

export default async function HomePage() {
  const content = loadHomepageSections();
  const { theme, banners, bannersUnavailable } = await loadPublicStore();
  const [hero, ...collections] = banners;
  const caspian = theme.logo === "caspian";
  return <main>
    <StorefrontHero heading={hero?.heading ?? theme.name} description={hero?.description} imageId={hero?.media_id} caspian={caspian} />
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Cargando el catálogo…</p>}>
      <HomeCatalog content={content} caspian={caspian} />
      {bannersUnavailable && !caspian && <p role="status" className="text-sm text-muted-foreground">Las imágenes de portada no están disponibles.</p>}
      {collections.length > 0 && <ItemCarousel title="Colecciones" wide>
        {collections.map((banner) => <article key={banner.id} className="overflow-hidden rounded-card border border-border bg-card">
          <div className="relative aspect-video bg-muted">
            <Image src={"/media/" + banner.media_id} alt="" fill unoptimized sizes="(max-width: 639px) 85vw, 48vw" className="object-cover" />
          </div>
          <h3 className="theme-heading p-4 text-xl [overflow-wrap:anywhere] sm:p-5">{banner.heading}</h3>
        </article>)}
      </ItemCarousel>}
    </Suspense>
  </main>;
}
