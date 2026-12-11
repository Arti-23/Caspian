import { loadPublicCatalog } from "../../../shared/catalog/public-catalog";
import { catalogFilters, catalogPageLink } from "../../../shared/catalog/public-filters";
import { publicSiteOrigin } from "../../../shared/catalog/seo";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { TextLink } from "../../../shared/ui/text-link";
import { ProductTile } from "../_components/product-tile";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  const origin = publicSiteOrigin();
  return { title: "Catálogo", alternates: { canonical: origin && new URL("/catalogo", origin) } };
}

export default async function CatalogPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = catalogFilters(await searchParams);
  const { entries, categories, unavailable } = await loadPublicCatalog(filters);
  const activeCategory = categories.find(({ slug }) => slug === filters.category);

  return (
    <main className="mx-auto grid max-w-7xl gap-7 px-4 pt-6 sm:gap-9 sm:px-8 sm:pt-10">
      <header className="grid gap-2 rounded-overlay border border-border bg-linear-to-br from-card to-accent-subtle px-5 py-7 sm:px-9 sm:py-10">
        <h1 className="theme-heading text-4xl sm:text-5xl">Catálogo</h1>
        {activeCategory && <p className="text-muted-foreground">{activeCategory.name}</p>}
      </header>
      {unavailable ? <p role="status">El catálogo no está disponible en este momento.</p> : (
        <>
          <form action="/catalogo" className="grid min-w-0 items-end gap-3 rounded-card border border-border bg-card p-4 shadow-raised md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="grid gap-1">Buscar
              <Input type="search" name="q" maxLength={100} defaultValue={filters.query} />
            </label>
            <label className="grid gap-1">Categoría
              <select name="categoria" defaultValue={filters.category} className="ui-field min-h-11 px-3 py-2">
                <option value="">Todas</option>
                {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
              </select>
            </label>
            <label className="grid gap-1">Ordenar por
              <select name="orden" defaultValue={filters.order} className="ui-field min-h-11 px-3 py-2">
                <option value="recent">Más recientes</option>
                <option value="price-low">Menor precio</option>
                <option value="price-high">Mayor precio</option>
                <option value="name">Nombre</option>
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" name="disponibles" value="1" defaultChecked={filters.available} />
                Solo disponibles
              </label>
              <Button type="submit">Aplicar filtros</Button>
            </div>
          </form>
          {entries.length === 0 ? (
            <div className="grid gap-2 rounded-card border border-border bg-card p-6"><p>No encontramos productos con esos filtros.</p><TextLink href="/catalogo">Ver todo el catálogo</TextLink></div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.slice(0, 24).map((entry) => (
                <li key={entry.id} className="min-w-0"><ProductTile entry={entry} /></li>
              ))}
            </ul>
          )}
          {(filters.page > 1 || (filters.page < 10_000 && entries.length > 24)) && (
            <nav aria-label="Paginación del catálogo" className="flex flex-wrap gap-5">
              {filters.page > 1 && <TextLink href={catalogPageLink(filters, filters.page - 1)}>Anterior</TextLink>}
              <span>Página {filters.page}</span>
              {entries.length > 24 && filters.page < 10_000 && <TextLink href={catalogPageLink(filters, filters.page + 1)}>Siguiente</TextLink>}
            </nav>
          )}
        </>
      )}
    </main>
  );
}
