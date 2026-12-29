import Link from "next/link";
import { Suspense } from "react";
import { loadHomepageSections } from "../../shared/catalog/public-catalog";
import type { HomepageTitles } from "../../shared/catalog/homepage-titles";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { publicSiteOrigin } from "../../shared/catalog/seo";
import { storefrontMediaPath } from "../../shared/catalog/storefront-products";
import { CategoryAccordion } from "./_components/category-accordion";
import { ProductGrid } from "./_components/product-tile";
import { heroPhotoSlots, StorefrontHero } from "./_components/storefront-hero";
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
  cestos: "Para guardar mantas, juguetes y lo que queda dando vueltas.",
  organizadores: "Bolsillos y compartimentos para tener todo a mano.",
  almohadones: "Texturas suaves para el sillón o la cama.",
  "flores-de-tela": "Ramos y flores textiles para decorar o regalar.",
};

async function HomeCatalog({ content, caspian, titles }: {
  content: ReturnType<typeof loadHomepageSections>; caspian: boolean; titles: HomepageTitles;
}) {
  const { categories, products, unavailable } = await content;
  return <>
    <CategoryAccordion headingText={titles.categories} categories={categories.map((category, order) => ({
      id: category.slug, title: category.name, order,
      description: caspian ? categoryText[category.slug] : undefined,
      image: { src: storefrontMediaPath(category.image), alt: category.image.alt_text },
      href: "/catalogo?" + new URLSearchParams({ categoria: category.slug }),
    }))} />
    {products.length > 0 && <section aria-labelledby="home-featured" className={s.featured}>
      <div className={s.sectionHead}>
        <h2 id="home-featured">{titles.featured}</h2>
        <Link href="/catalogo" className={s.featuredLink}>Ver catálogo <Icon name="arrow" /></Link>
      </div>
      <ProductGrid entries={products} featured />
    </section>}
    {unavailable && <p role="status" className="text-sm text-muted-foreground">Parte del catálogo no está disponible en este momento.</p>}
  </>;
}

export default async function HomePage() {
  const content = loadHomepageSections();
  const { theme, banners, bannersUnavailable, heroCopy, homepageTitles } = await loadPublicStore();
  const hero = banners[0];
  const photos = banners.slice(0, heroPhotoSlots.length).map(({ media_id }) => ({ src: `/media/${media_id}`, alt: "" }));
  const caspian = theme.logo === "caspian";
  if (caspian) {
    const { products, categories } = await content;
    for (const product of products) {
      for (const media of product.media) {
        if (media.kind === "image") photos.push({ src: storefrontMediaPath(media), alt: product.name });
      }
    }
    for (const category of categories) {
      photos.push({ src: storefrontMediaPath(category.image), alt: category.name });
    }
  }
  return <main>
    <StorefrontHero copy={heroCopy} heading={hero?.heading ?? (caspian ? "Hecho a mano" : theme.name)} description={hero?.description} photos={photos} caspian={caspian} />
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Cargando el catálogo…</p>}>
      <HomeCatalog content={content} caspian={caspian} titles={homepageTitles} />
      {bannersUnavailable && !caspian && <p role="status" className="text-sm text-muted-foreground">Las imágenes de portada no están disponibles.</p>}
    </Suspense>
  </main>;
}
