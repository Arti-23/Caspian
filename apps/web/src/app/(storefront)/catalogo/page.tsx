import Link from "next/link";
import { loadPublicCatalog } from "../../../shared/catalog/public-catalog";
import { catalogFilters, catalogPageLink } from "../../../shared/catalog/public-filters";
import { publicSiteOrigin } from "../../../shared/catalog/seo";
import { CatalogSearch, CatalogToolbar } from "../_components/catalog-controls";
import { ProductGrid } from "../_components/product-tile";
import s from "../_components/storefront.module.css";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  const origin = publicSiteOrigin();
  return { title: "Catálogo", alternates: { canonical: origin && new URL("/catalogo", origin) } };
}

export default async function CatalogPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = catalogFilters(await searchParams);
  const { entries, categories, unavailable, hasMore } = await loadPublicCatalog(filters);
  const activeCategory = categories.find(({ slug }) => slug === filters.category);
  const title = activeCategory?.name ?? "Catálogo";

  return <main className={s.page}>
    <nav aria-label="Migas de pan" className={s.trail}>
      <Link href="/">Inicio</Link><span aria-hidden="true">/</span><span aria-current="page">Catálogo</span>
    </nav>
    <div className={s.sectionHead}>
      <h1 className={s.title}>{title}</h1>
      {!unavailable && <CatalogSearch filters={filters} />}
    </div>
    {unavailable ? <p role="status">El catálogo no está disponible en este momento.</p> : <>
      <CatalogToolbar filters={filters} categories={categories} />
      <div className={s.resultLine}>
        <span role="status">{entries.length} {entries.length === 1 ? "producto" : "productos"}{hasMore || filters.page > 1 ? " en esta página" : ""}</span>
        {activeCategory && <Link href={catalogPageLink({ ...filters, category: "" }, 1)} scroll={false}
          aria-label={"Quitar filtro " + title}>{title} ×</Link>}
        {filters.query && <Link href={catalogPageLink({ ...filters, query: "" }, 1)} scroll={false}
          aria-label={"Quitar búsqueda " + filters.query}>{filters.query} ×</Link>}
        {filters.available && <Link href={catalogPageLink({ ...filters, available: false }, 1)} scroll={false}>Quitar disponibilidad ×</Link>}
        {(filters.category || filters.query || filters.available) && <Link href="/catalogo" scroll={false}>Limpiar filtros</Link>}
      </div>
      {entries.length ? <ProductGrid entries={entries} category={activeCategory?.slug} /> : <div className={s.empty}>
        <h2>Sin resultados</h2><p>Probá otra búsqueda o quitá algún filtro.</p>
        <Link href="/catalogo" className="ui-button inline-flex items-center">Ver todo el catálogo</Link>
      </div>}
      {(filters.page > 1 || hasMore) && <nav aria-label="Paginación del catálogo" className={s.pagination}>
        {filters.page > 1 && <Link href={catalogPageLink(filters, filters.page - 1)}>Anterior</Link>}
        <span>Página {filters.page}</span>
        {filters.page < 10_000 && hasMore && <Link href={catalogPageLink(filters, filters.page + 1)}>Siguiente</Link>}
      </nav>}
    </>}
  </main>;
}
