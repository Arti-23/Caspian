import { createClient } from "@supabase/supabase-js";
import Image from "next/image";
import { catalogFilters, catalogPageLink } from "../../../shared/catalog/public-filters";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";
import { publicSiteOrigin } from "../../../shared/catalog/seo";
import { supabaseConfig } from "../../../shared/supabase/config";
import { Button } from "../../../shared/ui/button";
import { Card } from "../../../shared/ui/card";
import { Input } from "../../../shared/ui/input";
import { TextLink } from "../../../shared/ui/text-link";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  const origin = publicSiteOrigin();
  return { title: "Catálogo", alternates: { canonical: origin && new URL("/catalogo", origin) } };
}

type Entry = {
  id: string; slug: string; name: string; description: string; price_cents: number;
  available: boolean; image_id: string | null; image_alt: string | null;
};

export default async function CatalogPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = catalogFilters(await searchParams);
  const config = supabaseConfig();
  const client = config && createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [products, categories] = client ? await Promise.all([
    client.rpc("catalog_page", {
      search_text: filters.query, category_slug: filters.category, only_available: filters.available,
      sort_by: filters.order, page_number: filters.page,
    }),
    client.from("categories").select("slug,name").eq("published", true).order("name"),
  ]) : [null, null];
  const unavailable = !products || products.error || !categories || categories.error;
  const entries = (products?.data ?? []) as Entry[];

  return (
    <main className="mx-auto grid max-w-6xl gap-7 px-6 py-10">
      <header className="grid gap-3">
        <nav aria-label="Tienda" className="flex flex-wrap gap-4"><TextLink href="/">Inicio</TextLink><TextLink href="/carrito">Carrito</TextLink></nav>
        <h1 className="theme-heading text-4xl">Catálogo</h1>
      </header>
      {unavailable ? <p role="status">El catálogo no está disponible en este momento.</p> : (
        <>
          <form action="/catalogo" className="grid items-end gap-3 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
            <label className="grid gap-1">Buscar
              <Input type="search" name="q" maxLength={100} defaultValue={filters.query} />
            </label>
            <label className="grid gap-1">Categoría
              <select name="categoria" defaultValue={filters.category} className="ui-field min-h-11 px-3 py-2">
                <option value="">Todas</option>
                {categories.data.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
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
            <div className="grid gap-2"><p>No encontramos productos con esos filtros.</p><TextLink href="/catalogo">Ver todo el catálogo</TextLink></div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {entries.slice(0, 24).map((entry) => (
                <li key={entry.id}>
                  <Card className="grid h-full content-start gap-3">
                    {entry.image_id && (
                      <div className="relative aspect-[4/3]">
                        <Image src={"/media/" + entry.image_id} alt={entry.image_alt ?? ""} fill unoptimized
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="rounded object-cover" />
                      </div>
                    )}
                    <h2 className="text-xl font-semibold"><TextLink href={"/catalogo/" + entry.slug}>{entry.name}</TextLink></h2>
                    {entry.description && <p className="line-clamp-3">{entry.description}</p>}
                    <p>{formatCatalogPrice(entry.price_cents)}</p>
                    {!entry.available && <p>Sin disponibilidad</p>}
                  </Card>
                </li>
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
