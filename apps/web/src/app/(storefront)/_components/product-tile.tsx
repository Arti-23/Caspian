"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { CatalogItem } from "../../../shared/catalog/public-catalog";
import { selectedProductVariant } from "../../../shared/catalog/product-selection";
import { needsVariantPicker, storefrontSelection, storefrontVariantLabel, variantOptionSummary } from "../../../shared/catalog/storefront-products";
import { useCart } from "../../../shared/cart/use-cart";
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../shared/ui/dialog";
import { ProductDetails } from "../catalogo/[slug]/product-details";
import { ProductPhoto, ProductPrice, ThumbnailStrip, VariantButtons } from "./product-controls";
import { Icon } from "./storefront-icons";
import { useOpenCart } from "./cart-drawer";
import { useMasonryGrid } from "./use-masonry-grid";
import masonry from "./masonry-grid.module.css";
import s from "./product.module.css";

export function ProductGrid({ entries, category, featured, preview, catalog }: {
  entries: readonly CatalogItem[]; category?: string; featured?: boolean; preview?: boolean; catalog?: boolean;
}) {
  const grid = useMasonryGrid(entries.map(({ id }) => id).join(","), true);
  return <div ref={grid} data-preview={preview || undefined} data-catalog={catalog || undefined} className={s.grid + " " + masonry.masonry}>
    {entries.map((entry) => <ProductTile key={entry.id} entry={entry} category={category} heading={featured ? "h3" : "h2"} />)}
  </div>;
}

export function ProductTile({ entry, category, heading: Heading }: {
  entry: CatalogItem; category?: string; heading: "h2" | "h3";
}) {
  const [variantId, setVariantId] = useState<string>();
  const [mediaId, setMediaId] = useState<string>();
  const [quickOpen, setQuickOpen] = useState(false);
  const [error, setError] = useState(false);
  const add = useCart((cart) => cart.add);
  const openCart = useOpenCart();
  const needsPicker = needsVariantPicker(entry.variants);
  const summaryId = useId();
  const optionSummary = needsPicker ? variantOptionSummary(entry.variants, entry.attribute_display) : "";
  const variant = needsPicker ? selectedProductVariant(entry.variants) : storefrontSelection(entry.variants, variantId);
  const fromPrice = needsPicker && entry.variants.some((option) => option.available && option.price_cents !== variant?.price_cents);
  const gallery = entry.media.filter((media) => media.kind === "image").slice(0, 2);
  const image = gallery.find((media) => media.id === mediaId) ?? gallery[0];
  const path = "/catalogo/" + entry.id;
  const href = variant && !variant.is_default ? path + "?" + new URLSearchParams({ opcion: variant.id }) : path;

  return <article className={s.card} data-category={entry.category || category || undefined}>
    <DialogRoot open={quickOpen} onOpenChange={setQuickOpen}>
      <div className={s.cardPhoto}>
        <Link href={href} aria-label={"Ver " + entry.name} className={s.photo}><ProductPhoto media={image} name={entry.name} card /></Link>
        <ThumbnailStrip media={gallery} selected={image?.id} onSelect={setMediaId} name={entry.name} />
        {!needsPicker && <DialogTrigger className={s.quickLink + " absolute! border-0! bg-card! p-0!"} aria-label={"Vista rápida de " + entry.name}>
          <Icon name="eye" />
        </DialogTrigger>}
      </div>
      <div className={s.heading}>
        <Heading><Link href={href}>{entry.name}</Link></Heading>
        <ProductPrice variant={variant} listedPrice={entry.listedPrice} from={fromPrice} />
      </div>
      <div className={s.cardPurchase}>
        {!needsPicker && <VariantButtons variants={entry.variants} selected={variant?.id} name={entry.name} onSelect={(id) => {
          setVariantId(id); setError(false);
        }} />}
        {needsPicker ? <>
          {optionSummary && <span id={summaryId} className={s.optionSummary}>{optionSummary}</span>}
          <Link href={href} className={s.cardAdd} aria-label={"Elegir opciones de " + entry.name}
            aria-describedby={optionSummary ? summaryId : undefined}>
            Elegir opciones <Icon name="arrow" />
          </Link>
        </> : variant ? <button type="button" className={s.cardAdd} aria-haspopup="dialog"
          aria-label={"Agregar al carrito · " + entry.name} onClick={() => {
          const added = add({
            variantId: variant.id, productId: entry.id, slug: entry.slug, productName: entry.name,
            variantName: variant.is_default ? null : storefrontVariantLabel(variant),
            unitPriceCents: variant.price_cents, originalUnitPriceCents: variant.original_price_cents,
            imageId: image?.src ? undefined : image?.id,
          });
          setError(!added);
          if (added) openCart?.();
        }}><Icon name="bagAdd" /><span>Agregar</span></button>
          : <Link href={href} className={s.cardAdd}>Ver ficha <Icon name="arrow" /></Link>}
      </div>
      {error && <p role="alert" className="text-danger-foreground">No se pudo agregar al carrito.</p>}
      {!needsPicker && <DialogContent title="Vista rápida" placement="right" className="bg-background! sm:max-w-120!"
        dismissOnOutside initialFocus="title"
        headerAction={<DialogClose aria-label="Cerrar panel" className="border-0! bg-transparent! px-0!"><Icon name="close" /></DialogClose>}>
        {quickOpen && <ProductDetails product={entry} initialVariantId={variant?.id} initialMediaId={image?.id} onClose={() => setQuickOpen(false)} />}
      </DialogContent>}
    </DialogRoot>
  </article>;
}
