"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "../../../../shared/cart/use-cart";
import { storefrontSelection, storefrontVariantLabel, type StorefrontProduct } from "../../../../shared/catalog/storefront-products";
import { Icon } from "../../_components/storefront-icons";
import { ProductPhoto, ProductPrice, ThumbnailStrip, VariantButtons } from "../../_components/product-controls";
import { useOpenCart } from "../../_components/cart-drawer";
import s from "../../_components/product.module.css";
import layout from "../../_components/storefront.module.css";

export function ProductDetails({ product, initialVariantId, initialMediaId, onClose }: {
  product: StorefrontProduct; initialVariantId?: string; initialMediaId?: string; onClose?: () => void;
}) {
  const [variantId, setVariantId] = useState(initialVariantId);
  const [mediaId, setMediaId] = useState(initialMediaId);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState(false);
  const add = useCart((cart) => cart.add);
  const openCart = useOpenCart();
  const variant = storefrontSelection(product.variants, variantId);
  const media = product.media.find((item) => item.id === mediaId) ?? product.media[0];
  const image = media?.kind === "image" ? media : product.media.find((item) => item.kind === "image");
  const quick = onClose !== undefined;
  const path = "/catalogo/" + product.slug;
  const href = variant && !variant.is_default ? path + "?" + new URLSearchParams({ opcion: variant.id }) : path;
  const extraAttributes = Object.entries(variant?.attributes ?? {}).filter(([label, value]) =>
    !["tamaño", "medida", "medidas", "size"].includes(label.toLocaleLowerCase("es-AR"))
    && (typeof value === "string" || typeof value === "number"));

  return <div className={quick ? s.quickBody : s.detail}>
    <section className={s.gallery} aria-label="Galería del producto">
      <div className={s.photo}><ProductPhoto media={media} name={product.name} /></div>
      <ThumbnailStrip media={product.media} selected={media?.id} onSelect={setMediaId} name={product.name} />
    </section>
    <section className={s.info} aria-label="Detalles del producto">
      {quick ? <h3>{product.name}</h3> : <h1 className={layout.title}>{product.name}</h1>}
      {product.description && <p className="whitespace-pre-line text-muted-foreground">{product.description}</p>}
      <ProductPrice variant={variant} showAvailable />
      <VariantButtons variants={product.variants} selected={variant?.id} name={product.name} onSelect={(id) => {
        setVariantId(id); setError(false);
      }} />
      {extraAttributes.length > 0 && <dl className="text-sm text-muted-foreground">
        {extraAttributes.map(([label, value]) => <div key={label} className="flex gap-2"><dt>{label}</dt><dd>{String(value)}</dd></div>)}
      </dl>}
      {variant && <div className={s.purchase}>
        <div className={s.stepper} role="group" aria-label={"Cantidad de " + product.name}>
          <button type="button" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} aria-label="Restar una unidad">−</button>
          <output>{quantity}</output>
          <button type="button" disabled={quantity >= 999} onClick={() => setQuantity(quantity + 1)} aria-label="Sumar una unidad">+</button>
        </div>
        <button type="button" className={s.cta} disabled={!variant.available} aria-haspopup="dialog" onClick={() => {
          const added = add({
            variantId: variant.id, slug: product.slug, productName: product.name,
            variantName: variant.is_default ? null : storefrontVariantLabel(variant),
            unitPriceCents: variant.price_cents, originalUnitPriceCents: variant.original_price_cents,
            imageId: image?.src ? undefined : image?.id,
          }, quantity);
          setError(!added);
          if (added) { onClose?.(); openCart?.(); }
        }}>{variant.available ? "Agregar al carrito" : "Sin stock"}</button>
      </div>}
      {error && <p role="alert" className="text-danger-foreground">No se pudo agregar al carrito.</p>}
      {quick && <Link className="ui-link inline-flex min-h-11 items-center gap-2 text-sm" onNavigate={onClose} href={href}>
        Ver ficha completa <Icon name="arrow" />
      </Link>}
    </section>
  </div>;
}
