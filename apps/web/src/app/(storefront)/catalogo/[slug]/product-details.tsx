"use client";

import Image from "next/image";
import { useState } from "react";
import { useCart } from "../../../../shared/cart/use-cart";
import { formatCatalogPrice, selectedProductVariant, type PublicVariant } from "../../../../shared/catalog/product-selection";
import { Button } from "../../../../shared/ui/button";
import { DialogTrigger } from "../../../../shared/ui/dialog";

type Media = { id: string; kind: "image" | "video"; alt_text: string };

export function ProductDetails({ media, productName, description, slug, variants }: {
  media: Media[]; productName: string; description: string; slug: string; variants: PublicVariant[];
}) {
  const [selectedId, setSelectedId] = useState<string>();
  const [mediaId, setMediaId] = useState<string>();
  const [feedback, setFeedback] = useState("");
  const add = useCart((cart) => cart.add);
  const selected = selectedProductVariant(variants, selectedId);
  const activeIndex = Math.max(0, media.findIndex((item) => item.id === mediaId));
  const active = media[activeIndex];
  const cartImage = active?.kind === "image" ? active : media.find((item) => item.kind === "image");
  const isSimple = variants.length === 1 && selected?.is_default;
  const selectedAttributes = Object.entries(selected?.attributes ?? {})
    .filter((entry): entry is [string, string | number] => typeof entry[1] === "string" || typeof entry[1] === "number");
  return (
    <div className={active ? "grid min-w-0 items-start gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10" : "grid max-w-3xl gap-6"}>
      {active && <section aria-label="Galería del producto" className="grid min-w-0 gap-3">
        <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-overlay border border-border bg-muted">
          {active.kind === "image" ? (
            <Image src={"/media/" + active.id} alt={active.alt_text || productName} fill unoptimized
              sizes="(max-width: 768px) 100vw, 60vw" className="object-contain" />
          ) : (
            <video key={active.id} src={"/media/" + active.id} controls playsInline preload="metadata"
              aria-label={active.alt_text || "Video de " + productName} className="absolute inset-0 h-full w-full" />
          )}
        </div>
        {media.length > 1 && <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className="text-sm text-muted-foreground">{active.kind === "video" ? "Video" : "Imagen"} {activeIndex + 1} de {media.length}</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="rounded-full! px-0 text-xl" aria-label="Anterior en la galería"
                onClick={() => setMediaId(media[(activeIndex + media.length - 1) % media.length].id)}>‹</Button>
              <Button variant="secondary" className="rounded-full! px-0 text-xl" aria-label="Siguiente en la galería"
                onClick={() => setMediaId(media[(activeIndex + 1) % media.length].id)}>›</Button>
            </div>
          </div>
          <ul className="flex min-w-0 gap-2 overflow-x-auto p-1" aria-label="Miniaturas de la galería">
            {media.map((item, index) => (
              <li key={item.id} className="shrink-0">
                <button type="button" aria-label={(item.kind === "image" ? "Ver imagen " : "Ver video ") + (index + 1)}
                  aria-pressed={active.id === item.id} onClick={() => setMediaId(item.id)}
                  className="relative grid size-17 place-items-center overflow-hidden rounded-control border border-border bg-card text-xs hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:outline-2 aria-pressed:outline-primary">
                  {item.kind === "image" ? <Image src={"/media/" + item.id} alt="" fill unoptimized sizes="68px" className="object-cover" />
                    : <span>Video</span>}
                </button>
              </li>
            ))}
          </ul>
        </>}
      </section>}
      <section aria-label="Detalles del producto" className="grid min-w-0 gap-5 rounded-overlay border border-border bg-card p-5 shadow-raised sm:p-7">
        <header className="grid gap-3">
          <h1 className="theme-heading text-4xl leading-tight [overflow-wrap:anywhere] sm:text-5xl">{productName}</h1>
          {description && <p className="max-w-prose whitespace-pre-line text-muted-foreground">{description}</p>}
        </header>
        {selected && !isSimple && (
          <label className="grid min-w-0 max-w-sm gap-1 font-semibold">Variante
            <select className="ui-field min-h-11 px-3 py-2" value={selected.id}
              onChange={(event) => { setSelectedId(event.target.value); setFeedback(""); }}>
              {variants.map((variant) => <option key={variant.id} value={variant.id}>
                {variant.name}{variant.available ? "" : " · Sin disponibilidad"}
              </option>)}
            </select>
          </label>
        )}
        {selectedAttributes.length > 0 && <dl className="grid gap-1">
          {selectedAttributes.map(([name, value]) => <div key={name} className="flex gap-2">
            <dt className="capitalize">{name}</dt><dd>{value}</dd>
          </div>)}
        </dl>}
        <div aria-live="polite" className="grid justify-items-start gap-2 border-t border-border pt-4">
          {selected && <>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-3xl font-semibold tabular-nums">{formatCatalogPrice(selected.price_cents)}</p>
              {selected.original_price_cents > selected.price_cents &&
                <p className="text-sm text-muted-foreground">Antes <del>{formatCatalogPrice(selected.original_price_cents)}</del></p>}
            </div>
          </>}
          <p className={selected?.available
            ? "rounded-full bg-success px-3 py-1 text-sm font-medium text-success-foreground"
            : "rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground"}>
            {selected?.available ? "Disponible" : "Sin disponibilidad"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {selected?.available && <DialogTrigger variant="primary" className="grow sm:grow-0" onClick={(event) => {
            const added = add({ variantId: selected.id, slug, productName,
              variantName: isSimple ? null : selected.name, unitPriceCents: selected.price_cents,
              originalUnitPriceCents: selected.original_price_cents, imageId: cartImage?.id });
            if (!added) event.preventDefault();
            setFeedback(added ? "" : "No se pudo agregar al carrito");
          }}>Agregar al carrito</DialogTrigger>}
          <DialogTrigger>Ver carrito</DialogTrigger>
        </div>
        <p role="status" className="empty:hidden">{feedback}</p>
      </section>
    </div>
  );
}
