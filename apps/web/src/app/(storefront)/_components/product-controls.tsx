"use client";

import Image from "next/image";
import type { PublicVariant } from "../../../shared/catalog/product-selection";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";
import { storefrontMediaPath, storefrontVariantLabel, type StorefrontMedia } from "../../../shared/catalog/storefront-products";
import s from "./product.module.css";

export function ProductPhoto({ media, name, card }: { media?: StorefrontMedia; name: string; card?: boolean }) {
  if (!media) return <span className={s.noPhoto}>Sin imagen</span>;
  const src = storefrontMediaPath(media);
  if (media.kind === "video") return card ? <span className={s.noPhoto}>Video del producto</span>
    : <video key={src} src={src} controls playsInline preload="metadata" aria-label={media.alt_text || "Video de " + name} />;
  return <Image src={src} alt={media.alt_text || name} fill unoptimized sizes={card ? "(max-width: 980px) 50vw, 33vw" : "60vw"} />;
}

export function ThumbnailStrip({ media, selected, onSelect, name }: {
  media: readonly StorefrontMedia[]; selected?: string; onSelect: (id: string) => void; name: string;
}) {
  if (media.length < 2) return null;
  return <div className={s.thumbs} role="group" aria-label={"Fotos de " + name}>
    {media.map((item, index) => <button key={item.id} type="button" aria-pressed={item.id === selected}
      aria-label={item.alt_text || (item.kind === "image" ? "Foto " : "Video ") + (index + 1)}
      onClick={() => onSelect(item.id)}>
      {item.kind === "image" ? <Image src={storefrontMediaPath(item)} alt="" fill unoptimized sizes="44px" /> : "Video"}
    </button>)}
  </div>;
}

export function VariantButtons({ variants, selected, onSelect, name }: {
  variants: readonly PublicVariant[]; selected?: string; onSelect: (id: string) => void; name: string;
}) {
  if (!variants.length || (variants.length === 1 && variants[0].is_default)) return null;
  return <fieldset className={s.sizes}>
    <legend className="sr-only">Tamaño de {name}</legend>
    <div>{variants.map((variant) => {
      const label = storefrontVariantLabel(variant);
      return <button key={variant.id} type="button" aria-pressed={selected === variant.id}
        data-available={variant.available} aria-label={label + (variant.available ? "" : " sin stock")}
        onClick={() => onSelect(variant.id)}>{label}</button>;
    })}</div>
  </fieldset>;
}

export function ProductPrice({ variant, listedPrice, listedAvailable, showAvailable }: {
  variant?: PublicVariant; listedPrice?: number; listedAvailable?: boolean; showAvailable?: boolean;
}) {
  const amount = variant?.price_cents ?? listedPrice;
  const available = variant?.available ?? listedAvailable;
  return <div className={s.price} aria-live="polite" aria-atomic="true">
    {amount !== undefined && <p><strong>{formatCatalogPrice(amount)}</strong>
      {variant && variant.original_price_cents > amount && <del>{formatCatalogPrice(variant.original_price_cents)}</del>}
    </p>}
    {available === false && <span className="text-danger-foreground">Sin stock</span>}
    {available === true && showAvailable && <span className="text-success-foreground">Disponible</span>}
  </div>;
}
