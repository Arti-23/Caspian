"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { catalogPageLink, type catalogFilters } from "../../../shared/catalog/public-filters";
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../shared/ui/dialog";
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

export function CatalogCategories({ filters, categories }: {
  filters: Filters;
  categories: readonly { slug: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const active = categories.find(({ slug }) => slug === filters.category);
  const normalize = (value: string) => value.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "");
  const term = normalize(query.trim());
  const visible = categories.filter(({ name }) => normalize(name).includes(term));

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) setQuery("");
  }

  return <DialogRoot open={open} onOpenChange={changeOpen}>
    <DialogTrigger className={s.categoryTrigger}>
      <Icon name="categories" />
      <span>Categorías</span>
      <Icon name="chevronDown" />
    </DialogTrigger>
    <DialogContent title="Categorías" placement="right" dismissOnOutside initialFocus="title"
      className={s.categoryDrawer}
      headerAction={<DialogClose variant="secondary" aria-label="Cerrar categorías" className={s.categoryClose}><Icon name="close" /></DialogClose>}>
      <div className={s.categoryContent}>
        {categories.length >= 8 && <div className={s.categorySearch}>
          <Icon name="search" />
          <input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)}
            aria-label="Buscar categorías" placeholder="Buscar categorías" />
        </div>}
        <nav aria-label="Filtrar por categoría">
          <ul className={s.categoryList}>
            {[...(!term ? [{ slug: "", name: "Todas las categorías" }] : []), ...visible].map(({ slug, name }) => {
              const selected = (active?.slug ?? "") === slug;
              return <li key={slug}>
                <Link href={catalogPageLink({ ...filters, category: slug }, 1)} scroll={false}
                  aria-current={selected ? "page" : undefined} onNavigate={() => changeOpen(false)}>
                  {name}
                  <Icon name={selected ? "check" : "arrow"} />
                </Link>
              </li>;
            })}
          </ul>
        </nav>
        {term && visible.length === 0 && <p role="status" className={s.noCategories}>No encontramos categorías con ese nombre.</p>}
      </div>
    </DialogContent>
  </DialogRoot>;
}
