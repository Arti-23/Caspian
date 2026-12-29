import type { ReactNode } from "react";
import type { CatalogItem } from "../../../shared/catalog/public-catalog";
import type { Theme } from "../../../shared/theme/presets";
import { ThemeScope } from "../../../shared/theme/theme-scope";
import { ProductTile } from "../../(storefront)/_components/product-tile";

export function StorefrontPreview({ theme, title, children, id, scroll = false, interactive = false }: {
  theme: Theme; title: string; children: ReactNode; id?: string; scroll?: boolean; interactive?: boolean;
}) {
  return <section id={id} className="grid min-w-0 content-start gap-2" aria-label={title}>
    <h3 className="text-sm font-semibold">{title}</h3>
    <div tabIndex={scroll ? 0 : undefined} aria-label={scroll ? title : undefined}
      className={`rounded-control border border-border ${scroll ? "max-h-[32rem] overflow-y-auto" : "overflow-hidden"}`}>
      <ThemeScope theme={theme}>
        <div inert={!interactive} className="p-3 [&_h2]:font-display [&_h3]:font-display">{children}</div>
      </ThemeScope>
    </div>
  </section>;
}

export function ProductCardPreview({ theme, entry, featured }: { theme: Theme; entry: CatalogItem; featured?: boolean }) {
  return <StorefrontPreview theme={theme} title={featured ? "Inicio · Los destacados" : "Catálogo"}>
    <ProductTile entry={entry} heading={featured ? "h3" : "h2"} />
  </StorefrontPreview>;
}
