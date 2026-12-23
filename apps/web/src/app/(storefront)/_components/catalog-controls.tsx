"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { catalogPageLink, type catalogFilters } from "../../../shared/catalog/public-filters";
import { Icon } from "./storefront-icons";
import s from "./storefront.module.css";

type Filters = ReturnType<typeof catalogFilters>;

export function CatalogSearch({ filters }: { filters: Filters }) {
  const router = useRouter();
  const [value, setValue] = useState(filters.query);
  const [composing, setComposing] = useState(false);
  const submitted = useRef(new Set<string>());
  const target = catalogPageLink({ ...filters, query: value.trim() }, 1);

  useEffect(() => {
    if (composing || value.trim() === filters.query) return;
    const timer = window.setTimeout(() => {
      submitted.current.add(value.trim());
      router.replace(target, { scroll: false });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [composing, value, filters.query, router, target]);

  useEffect(() => {
    if (!submitted.current.delete(filters.query)) setValue(filters.query);
  }, [filters.query]);

  useEffect(() => {
    function restore() {
      submitted.current.clear();
      setValue(new URLSearchParams(window.location.search).get("q") ?? "");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  return <div className={s.search} role="search" aria-label="Catálogo">
    <input id="catalog-search" type="search" value={value} maxLength={100} placeholder="Buscar productos"
      aria-label="Buscar productos" onChange={(event) => setValue(event.currentTarget.value)}
      onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} />
    {value && <button type="button" aria-label="Limpiar búsqueda" onClick={() => {
      setValue("");
      document.getElementById("catalog-search")?.focus();
    }}><Icon name="close" /></button>}
    <label htmlFor="catalog-search" aria-hidden="true"><Icon name="search" /></label>
  </div>;
}

export function CatalogToolbar({ filters, categories }: {
  filters: Filters;
  categories: readonly { slug: string; name: string }[];
}) {
  const router = useRouter();
  return <div className={s.toolbar}>
    <nav className={s.categoryButtons} aria-label="Filtrar por categoría">
      {[{ slug: "", name: "Todo" }, ...categories].map(({ slug, name }) =>
        <Link key={slug} href={catalogPageLink({ ...filters, category: slug }, 1)} scroll={false}
          aria-current={filters.category === slug ? "page" : undefined}>{name}</Link>)}
    </nav>
    <select aria-label="Ordenar productos" value={filters.order} onChange={(event) =>
      router.push(catalogPageLink({ ...filters, order: event.target.value as Filters["order"] }, 1), { scroll: false })}>
      <option value="recent">Más recientes</option>
      <option value="price-low">Menor precio</option>
      <option value="price-high">Mayor precio</option>
      <option value="name">Nombre A–Z</option>
    </select>
  </div>;
}
