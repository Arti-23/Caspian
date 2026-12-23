"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogItem } from "../../../shared/catalog/public-catalog";
import { storefrontSelection, storefrontVariantLabel } from "../../../shared/catalog/storefront-products";
import { useCart } from "../../../shared/cart/use-cart";
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../shared/ui/dialog";
import { ProductDetails } from "../catalogo/[slug]/product-details";
import { ProductPhoto, ProductPrice, ThumbnailStrip, VariantButtons } from "./product-controls";
import { Icon } from "./storefront-icons";
import { useOpenCart } from "./cart-drawer";
import { useMasonryGrid } from "./use-masonry-grid";
import masonry from "./masonry-grid.module.css";
import s from "./product.module.css";

export function ProductGrid({ entries, category, featured }: {
  entries: readonly CatalogItem[]; category?: string; featured?: boolean;
}) {
  const grid = useMasonryGrid(entries.map(({ id }) => id).join(","), true);
  return <div ref={grid} className={s.grid + " " + masonry.masonry}>
    {entries.map((entry) => <ProductTile key={entry.id} entry={entry} category={category} heading={featured ? "h3" : "h2"} />)}
  </div>;
}

function ProductTile({ entry, category, heading: Heading }: {
  entry: CatalogItem; category?: string; heading: "h2" | "h3";
}) {
  const [variantId, setVariantId] = useState<string>();
  const [mediaId, setMediaId] = useState<string>();
  const [quickOpen, setQuickOpen] = useState(false);
  const [error, setError] = useState(false);
  const add = useCart((cart) => cart.add);
  const openCart = useOpenCart();
  const variant = storefrontSelection(entry.variants, variantId);
  const gallery = entry.media.filter((media) => media.kind === "image");
  const image = gallery.find((media) => media.id === mediaId) ?? gallery[0];
  const path = "/catalogo/" + entry.slug;
  const href = variant && !variant.is_default ? path + "?" + new URLSearchParams({ opcion: variant.id }) : path;

  return <article className={s.card} data-category={entry.category || category || undefined}>
    <div className={s.cardPhoto}>
      <Link href={href} aria-label={"Ver " + entry.name} className={s.photo}><ProductPhoto media={image} name={entry.name} card /></Link>
      <DialogRoot open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogTrigger className={s.quickLink + " absolute! border-0! bg-card! p-0!"} aria-label={"Vista rápida de " + entry.name}>
          <Icon name="eye" />
        </DialogTrigger>
        <DialogContent title="Vista rápida" placement="right" className="bg-background! sm:max-w-120!"
          dismissOnOutside initialFocus="title"
          headerAction={<DialogClose aria-label="Cerrar panel" className="border-0! bg-transparent! px-0!"><Icon name="close" /></DialogClose>}>
          {quickOpen && <ProductDetails product={entry} initialVariantId={variant?.id} initialMediaId={image?.id} onClose={() => setQuickOpen(false)} />}
        </DialogContent>
      </DialogRoot>
    </div>
    <div className={s.heading} data-thumbnails={gallery.length > 1}>
      <ThumbnailStrip media={gallery} selected={image?.id} onSelect={setMediaId} name={entry.name} />
      <Heading className="leading-tight!"><Link href={href}>{entry.name}</Link></Heading>
      <ProductPrice variant={variant} listedPrice={entry.listedPrice} listedAvailable={entry.listedAvailable} />
    </div>
    <div className={s.purchase}>
      <VariantButtons variants={entry.variants} selected={variant?.id} name={entry.name} onSelect={(id) => {
        setVariantId(id); setError(false);
      }} />
      {variant ? <button type="button" className={s.cta} disabled={!variant.available} aria-haspopup="dialog" onClick={() => {
        const added = add({
          variantId: variant.id, slug: entry.slug, productName: entry.name,
          variantName: variant.is_default ? null : storefrontVariantLabel(variant),
          unitPriceCents: variant.price_cents, originalUnitPriceCents: variant.original_price_cents,
          imageId: image?.src ? undefined : image?.id,
        });
        setError(!added);
        if (added) openCart?.();
      }}>{variant.available ? "Agregar al carrito" : "Sin stock"}</button>
        : <Link href={href} className={s.cta}>Ver ficha completa</Link>}
    </div>
    {error && <p role="alert" className="text-danger-foreground">No se pudo agregar al carrito.</p>}
  </article>;
}
