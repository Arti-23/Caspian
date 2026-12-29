"use client";

import { useId, useRef, useState } from "react";
import styles from "./editor.module.css";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { ManagementIcon } from "../../../../_components/management-icon";

const searchText = (value: string) => value.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "");

export function ProductCategoryField({ categories, selected, onChange }: {
  categories: readonly { id: string; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const term = searchText(query.trim());
  const matches = categories.filter(({ name }) => searchText(name).includes(term));
  const selectedIds = new Set(selected);
  const picked = categories.filter(({ id }) => selectedIds.has(id));

  function remove(id: string) {
    onChange(selected.filter((item) => item !== id));
  }

  return <fieldset className="grid min-w-0 gap-2">
    <legend className="mb-1 font-semibold">Categorías</legend>
    {selected.map((id) => <input key={id} type="hidden" name="category" value={id} />)}
    <button ref={trigger} type="button" className="ui-field flex min-h-11 w-full min-w-0 items-center justify-between gap-2 px-3 py-2 text-start"
      aria-expanded={open} aria-controls={panelId} onClick={() => {
        setOpen(!open);
        if (!open) requestAnimationFrame(() => search.current?.focus());
      }}>
      <span className="truncate text-sm">{picked.length ? picked.map(({ name }) => name).join(", ") : "Elegir categorías"}</span>
      <ManagementIcon name="chevron" className={open ? "size-4! -rotate-90" : "size-4! rotate-90"} />
    </button>
    <div id={panelId} hidden={!open} className={styles.categories} onKeyDown={(event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <Input ref={search} type="search" aria-label="Buscar categorías" placeholder="Buscar categorías"
        value={query} onChange={(event) => {
          setQuery(event.currentTarget.value);
          if (results.current) results.current.scrollTop = 0;
        }}
        onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault(); }} />
      {picked.length > 0 && <ul aria-label="Categorías elegidas"
        className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto overscroll-contain">
        {picked.map(({ id, name }) => <li key={id} className="min-w-0">
          <Button variant="secondary" className="max-w-full gap-1.5 border-border bg-selection px-2.5"
            aria-label={`Quitar categoría ${name}`} onClick={() => { remove(id); search.current?.focus(); }}>
            <span className="[overflow-wrap:anywhere]">{name}</span><ManagementIcon name="close" className="size-4 shrink-0" />
          </Button>
        </li>)}
      </ul>}
      <p role="status" className="text-sm text-muted-foreground">
        {matches.length === 0 ? "No se encontraron categorías."
          : `${matches.length} ${matches.length === 1 ? "categoría" : "categorías"} · ${picked.length} ${picked.length === 1 ? "elegida" : "elegidas"}`}
      </p>
      {matches.length > 0 && <ul ref={results} aria-label="Categorías disponibles"
        className="max-h-56 min-w-0 divide-y divide-border overflow-y-auto overscroll-contain rounded-control border border-border">
        {matches.map(({ id, name }) => <li key={id}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 has-checked:bg-selection">
            <input type="checkbox" checked={selectedIds.has(id)} className="shrink-0"
              onChange={(event) => event.currentTarget.checked ? onChange([...selected, id]) : remove(id)} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
          </label>
        </li>)}
      </ul>}
      <button type="button" className={styles.link + " justify-self-end"} onClick={() => { setOpen(false); trigger.current?.focus(); }}>Listo</button>
    </div>
  </fieldset>;
}
