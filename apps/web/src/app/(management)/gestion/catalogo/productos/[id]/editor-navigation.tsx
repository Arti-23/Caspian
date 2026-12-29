"use client";

import { useRef, useState } from "react";
import { ManagementIcon } from "../../../../_components/management-icon";
import { ManagementSection } from "../../../../_components/management-page";
import styles from "./editor.module.css";

export const sections = ["Información general", "Fotografías", "Atributos", "Variantes y precios", "Ficha técnica", "Revisión"] as const;
export const reviewStep = sections.length - 1;
export type ReviewItem = {
  section: number;
  summary: string;
  error?: string;
  optional?: boolean;
};

export function EditorNavigation({ section, goTo, reviewed, items, dirty, preview, onPreview }: {
  section: number;
  goTo: (index: number) => void;
  reviewed: boolean;
  items: ReviewItem[];
  dirty: boolean;
  preview: boolean;
  onPreview: (open: boolean) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  return <nav aria-label="Secciones del editor" className={styles.navigation}
    onKeyDown={(event) => {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuToggle.current?.focus();
      }
    }}>
    <button type="button" ref={menuToggle} aria-expanded={menuOpen} aria-controls="secciones-producto"
      className={styles.menuToggle} onClick={() => setMenuOpen(!menuOpen)}>
      <span>{sections[section]}</span>
      <ManagementIcon name="chevron" className={menuOpen ? "size-4! -rotate-90" : "size-4! rotate-90"} />
    </button>
    <div id="secciones-producto" data-open={menuOpen} className={styles.steps}>
      {sections.map((label, index) => {
        const item = items.find((entry) => entry.section === index);
        const error = reviewed && item?.error;
        const done = item && !item.error && !item.optional;
        return <button key={label} type="button" className={styles.step}
          aria-current={section === index ? "step" : undefined} title={error || undefined}
          onClick={() => { setMenuOpen(false); goTo(index); }}>
          <span className={styles.marker} data-complete={done} data-error={Boolean(error)} aria-hidden="true">
            {error ? "!" : done ? <ManagementIcon name="check" className="size-3.5!" /> : index + 1}
          </span>
          {label}
        </button>;
      })}
    </div>
    <button type="button" className={styles.previewToggle} aria-pressed={preview} aria-controls="vista-previa-producto"
      onClick={() => { setMenuOpen(false); onPreview(!preview); }}>
      <ManagementIcon name={preview ? "edit" : "eye"} className="size-4!" /> {preview ? "Editar" : "Vista previa"}
    </button>
    <span role="status" className={styles.dirty}>{dirty && "Cambios sin guardar"}</span>
  </nav>;
}

export function ProductReview({ items, goTo, published, setPublished, creating }: {
  items: ReviewItem[];
  goTo: (index: number) => void;
  published: boolean;
  setPublished: (published: boolean) => void;
  creating: boolean;
}) {
  const count = items.filter((item) => item.error).length;
  const label = count ? (count === 1 ? "1 sección pendiente" : count + " secciones pendientes")
    : published ? "Listo para publicar" : "Listo para guardar";
  return <ManagementSection title="Revisión y publicación">
    <p role="status" className={"text-sm font-medium " + (count ? "text-danger-foreground" : "text-success-foreground")}>{label}</p>
    <ul className="min-w-0 divide-y divide-border">
      {items.map(({ section, error, summary, optional }) => <li key={section}>
        <button type="button" className={styles.reviewRow} onClick={() => goTo(section)}>
          <span className={styles.marker} data-error={Boolean(error)} data-complete={!optional && !error}>
            {error ? "!" : optional ? "–" : <ManagementIcon name="check" className="size-3.5!" />}
          </span>
          <span className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
            <strong className="font-semibold">{sections[section]}</strong>
            <span className={error ? "text-danger-foreground" : "text-muted-foreground"}>{error || summary}</span>
          </span>
          <ManagementIcon name="chevron" className="size-4! text-muted-foreground" />
        </button>
      </li>)}
    </ul>
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{creating ? "Guardar como" : "Estado al guardar"}</legend>
      <div className={styles.choices}>
        <label>
          <input type="radio" name="published" value="" checked={!published} onChange={() => setPublished(false)} />
          <span><strong>Borrador</strong>Solo en Gestión</span>
        </label>
        <label>
          <input type="radio" name="published" value="on" checked={published} onChange={() => setPublished(true)} />
          <span><strong>Publicado</strong>Visible en la tienda</span>
        </label>
      </div>
    </fieldset>
  </ManagementSection>;
}
