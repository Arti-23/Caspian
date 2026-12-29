"use client";

import Link from "next/link";
import { useState } from "react";
import { formatCatalogPrice } from "../../../../shared/catalog/product-selection";
import { ProductOptions } from "./product-options";
import { ProductInformation } from "./product-information";
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../../shared/ui/dialog";
import { useCart } from "../../../../shared/cart/use-cart";
import { storefrontSelection, storefrontVariantLabel, type StorefrontProduct } from "../../../../shared/catalog/storefront-products";
import { Icon } from "../../_components/storefront-icons";
import { ProductPhoto, ProductPrice, ThumbnailStrip } from "../../_components/product-controls";
import { useOpenCart } from "../../_components/cart-drawer";
import s from "../../_components/product.module.css";
import layout from "../../_components/storefront.module.css";

export function ProductDetails({ product, initialVariantId, initialMediaId, onClose, preview }: {
  product: StorefrontProduct; initialVariantId?: string; initialMediaId?: string; onClose?: () => void; preview?: "desktop" | "mobile";
}) {
  const [variantId, setVariantId] = useState(initialVariantId);
  const [mediaId, setMediaId] = useState(initialMediaId);
  const [quantityText, setQuantityText] = useState("1");
  const quantity = Number(quantityText);
  const validQuantity = /^[1-9][0-9]*$/.test(quantityText) && Number.isSafeInteger(quantity);
  const [error, setError] = useState(false);
  const add = useCart((cart) => cart.add);
  const openCart = useOpenCart();
  const variant = storefrontSelection(product.variants, variantId);
  const media = product.media.find((item) => item.id === mediaId) ??
    product.media.find((item) => item.id === variant?.photo_id) ?? product.media[0];
  const image = media?.kind === "image" ? media : product.media.find((item) => item.kind === "image");
  const quick = onClose !== undefined;
  const path = "/catalogo/" + product.id;
  const href = variant && !variant.is_default ? path + "?" + new URLSearchParams({ opcion: variant.id }) : path;
  const total = (variant?.price_cents ?? 0) * quantity;
  const canPurchase = Boolean(variant) && !variant?.previewPricePending && validQuantity && Number.isSafeInteger(total);
  const summary = variant && !variant.is_default ? variant.name : "Hecho a pedido";

  function selectVariant(id: string) {
    setVariantId(id);
    setError(false);
    if (product.variants.some((option) => option.id === id && option.photo_id)) setMediaId(undefined);
  }

  function purchase() {
    if (!variant || !canPurchase || preview) return;
    const added = add({
      variantId: variant.id, productId: product.id, slug: product.slug, productName: product.name,
      variantName: variant.is_default ? null : storefrontVariantLabel(variant),
      unitPriceCents: variant.price_cents, originalUnitPriceCents: variant.original_price_cents,
      imageId: image?.src ? undefined : image?.id,
    }, quantity);
    setError(!added);
    if (added) { onClose?.(); openCart?.(); }
  }

  const content = <div className={quick ? s.quickBody : s.detail} data-product-preview={preview}>
    <section className={s.gallery} aria-label="Galería del producto">
      <div className={s.photo}>
        <ProductPhoto media={media} name={product.name} />
        {!quick && media?.kind === "image" && <DialogRoot>
          <DialogTrigger aria-label="Ampliar imagen" className={s.enlargePhoto}><Icon name="search" /></DialogTrigger>
          <DialogContent title={product.name} initialFocus="title" dismissOnOutside className="sm:max-w-4xl!">
            <div className={s.enlargedPhoto}><ProductPhoto media={media} name={product.name} /></div>
            <DialogClose variant="secondary" className="mt-3">Cerrar imagen</DialogClose>
          </DialogContent>
        </DialogRoot>}
      </div>
      <ThumbnailStrip media={product.media} selected={media?.id} onSelect={setMediaId} name={product.name} />
    </section>
    <section className={s.info} aria-label="Detalles del producto">
      {quick ? <h3>{product.name}</h3> : preview ? <h3 className={layout.title}>{product.name}</h3> : <h1 className={layout.title}>{product.name}</h1>}
      <ProductPrice variant={variant} describeUnit={!quick} />
      {(quick ? product.summary || product.description : product.summary) &&
        <p className="whitespace-pre-line text-muted-foreground">{quick ? product.summary || product.description : product.summary}</p>}
      {!quick && product.highlights?.trim() && <ul className={s.highlights}>
        {product.highlights.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean).map((line, index) =>
          <li key={index}>{line}</li>)}
      </ul>}
      <div className={quick ? s.quickConfiguration : s.configuration} hidden={Boolean(preview && !variant)}>
        {!quick && variant && <h3 className={s.configurationTitle}>Configurá tu producto</h3>}
        <ProductOptions display={product.attribute_display} media={product.media} variants={product.variants}
          selected={variant} onSelect={selectVariant} />
        {!quick && variant && <div className={s.purchaseSummary} aria-live="polite">
          <p>Confeccionado bajo pedido</p>
          {validQuantity && <span>{summary} · {quantity} {quantity === 1 ? "unidad" : "unidades"}</span>}
          {canPurchase && <strong>Total {formatCatalogPrice(total)}</strong>}
        </div>}
        {variant && <div className={s.purchase}>
          <div className={s.stepper} role="group" aria-label={"Cantidad de " + product.name}>
            <button type="button" disabled={!validQuantity || quantity <= 1} onClick={() => setQuantityText(String(quantity - 1))} aria-label="Restar una unidad">−</button>
            <input aria-label="Cantidad" inputMode="numeric" value={quantityText}
              onChange={(event) => setQuantityText(event.currentTarget.value)}
              onBlur={() => { if (!validQuantity) setQuantityText("1"); }} />
            <button type="button" disabled={!validQuantity || !Number.isSafeInteger(quantity + 1)} onClick={() => setQuantityText(String(quantity + 1))} aria-label="Sumar una unidad">+</button>
          </div>
          <button type="button" className={s.cta} disabled={!canPurchase || Boolean(preview)} aria-haspopup="dialog" onClick={purchase}>Agregar al carrito</button>
        </div>}
      </div>
      {!quick && variant && <>
        {preview !== "desktop" && <div className={s.mobilePurchase}>
          <div><strong>{canPurchase ? formatCatalogPrice(total) : "—"}</strong>
            <span>{summary}{validQuantity && (quantity === 1 ? " · 1 unidad" : " · " + quantity + " unidades")}</span></div>
          <button type="button" className={s.cta} disabled={!canPurchase || Boolean(preview)} aria-haspopup="dialog"
            onClick={purchase}>Agregar al carrito</button>
        </div>}
      </>}
      {error && <p role="alert" className="text-danger-foreground">No se pudo agregar al carrito.</p>}
    </section>
    {!quick && <ProductInformation product={product} variant={variant} />}
  </div>;

  if (!quick) return content;

  return <div className={s.quickPanel}>
    {content}
    <footer className={s.quickFooter}>
      <Link className="ui-button inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 text-sm"
        data-variant="secondary" onNavigate={onClose} href={href}>
        Ver ficha completa <Icon name="arrow" />
      </Link>
    </footer>
  </div>;
}
