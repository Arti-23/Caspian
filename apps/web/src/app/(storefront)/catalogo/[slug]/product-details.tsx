"use client";

import Image from "next/image";
import { useState } from "react";
import { useCart } from "../../../../shared/cart/use-cart";
import { formatCatalogPrice, selectedProductVariant, type PublicVariant } from "../../../../shared/catalog/product-selection";
import { Button } from "../../../../shared/ui/button";
import { TextLink } from "../../../../shared/ui/text-link";

type Media = { id: string; kind: "image" | "video"; alt_text: string };

export function ProductDetails({ media, productName, slug, variants }: {
  media: Media[]; productName: string; slug: string; variants: PublicVariant[];
}) {
  const [selectedId, setSelectedId] = useState<string>();
  const [mediaId, setMediaId] = useState<string>();
  const [feedback, setFeedback] = useState("");
  const add = useCart((cart) => cart.add);
  const selected = selectedProductVariant(variants, selectedId);
  const cartQuantity = useCart((cart) => cart.lines.find((line) => line.variantId === selected?.id)?.quantity ?? 0);
  const active = media.find((item) => item.id === mediaId) ?? media[0];
  const isSimple = variants.length === 1 && selected?.is_default;
  const selectedAttributes = Object.entries(selected?.attributes ?? {})
    .filter((entry): entry is [string, string | number] => typeof entry[1] === "string" || typeof entry[1] === "number");
  return (
    <div className={active ? "grid items-start gap-7 md:grid-cols-[3fr_2fr]" : "grid gap-6"}>
      {active && <section aria-label="Galería del producto" className="grid min-w-0 gap-3">
        {active.kind === "image" ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-muted">
            <Image src={"/media/" + active.id} alt={active.alt_text || productName} fill unoptimized
              sizes="(max-width: 768px) 100vw, 60vw" className="object-contain" />
          </div>
        ) : (
          <video key={active.id} src={"/media/" + active.id} controls playsInline preload="metadata"
            aria-label={active.alt_text || "Video de " + productName} className="w-full rounded-card bg-muted" />
        )}
        {media.length > 1 && <div className="flex flex-wrap gap-2">
          {media.map((item, index) => <Button key={item.id} variant="secondary" aria-pressed={active.id === item.id}
            onClick={() => setMediaId(item.id)}>
            {item.kind === "video" ? "Video" : "Imagen"} {index + 1}
          </Button>)}
        </div>}
      </section>}
      <section aria-label="Precio y disponibilidad" className="grid gap-4">
        {selected && !isSimple && (
          <label className="grid max-w-sm gap-1">Variante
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
        <div aria-live="polite" className="grid gap-1">
          {selected && <>
            <p className="text-2xl font-semibold">{formatCatalogPrice(selected.price_cents)}</p>
            {selected.original_price_cents > selected.price_cents &&
              <p>Antes <del>{formatCatalogPrice(selected.original_price_cents)}</del></p>}
          </>}
          <p>{selected?.available ? "Disponible" : "Sin disponibilidad"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {selected?.available && <Button onClick={() => {
            const added = add({ variantId: selected.id, slug, productName,
              variantName: isSimple ? null : selected.name, unitPriceCents: selected.price_cents });
            setFeedback(added ? "Agregado al carrito" : "No se pudo agregar al carrito");
          }}>Agregar al carrito</Button>}
          <TextLink href="/carrito">Ver carrito</TextLink>
        </div>
        <p role="status">{feedback}{feedback && cartQuantity > 0 ? ` · ${cartQuantity} en el carrito` : ""}</p>
      </section>
    </div>
  );
}
