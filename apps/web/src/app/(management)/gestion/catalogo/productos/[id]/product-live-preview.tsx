"use client";

import { useState, useSyncExternalStore } from "react";
import type { CatalogItem } from "../../../../../../shared/catalog/public-catalog";
import type { Theme } from "../../../../../../shared/theme/presets";
import { ManagementIcon } from "../../../../_components/management-icon";
import { StorefrontPreview, ProductCardPreview } from "../../../../_components/storefront-preview";
import { ProductDetails } from "../../../../../(storefront)/catalogo/[slug]/product-details";
import styles from "./editor.module.css";

const screenQuery = "(min-width: 64rem)";
function subscribeToScreen(change: () => void) {
  const screen = window.matchMedia(screenQuery);
  screen.addEventListener("change", change);
  return () => screen.removeEventListener("change", change);
}

export function ProductLivePreview({ theme, entry }: { theme: Theme; entry: CatalogItem }) {
  const [mode, setMode] = useState<"detail" | "home" | "catalog">("detail");
  const [device, setDevice] = useState<"desktop" | "mobile">();
  const wide = useSyncExternalStore(subscribeToScreen, () => window.matchMedia(screenQuery).matches, () => true);
  const viewport = device ?? (wide ? "desktop" : "mobile");

  return <aside id="vista-previa-producto" aria-label="Vista previa en vivo" className={styles.preview}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="inline-flex items-center gap-2 font-semibold">
        <ManagementIcon name="eye" className="size-5 text-primary" /> Vista previa
      </h2>
      {mode === "detail" && <div role="group" aria-label="Tamaño de vista previa" className={styles.devices}>
        <button type="button" title="Escritorio" aria-label="Escritorio" aria-pressed={viewport === "desktop"}
          onClick={() => setDevice("desktop")}><ManagementIcon name="desktop" /></button>
        <button type="button" title="Móvil" aria-label="Móvil" aria-pressed={viewport === "mobile"}
          onClick={() => setDevice("mobile")}><ManagementIcon name="phone" /></button>
      </div>}
    </header>
    <div role="group" aria-label="Lugar en la tienda" className={styles.tabs}>
      {(["detail", "home", "catalog"] as const).map((location) =>
        <button key={location} type="button" aria-pressed={mode === location} onClick={() => setMode(location)}>
          {{ detail: "Ficha", home: "Inicio", catalog: "Catálogo" }[location]}
        </button>)}
    </div>
    <div className={styles.viewport} data-viewport={mode === "detail" ? viewport : "card"}>
      {mode === "detail" ?
        <StorefrontPreview theme={theme} title="Ficha del producto" interactive scroll>
          <ProductDetails product={entry} preview={viewport} />
        </StorefrontPreview> : <ProductCardPreview theme={theme} entry={entry} featured={mode === "home"} />}
    </div>
  </aside>;
}
