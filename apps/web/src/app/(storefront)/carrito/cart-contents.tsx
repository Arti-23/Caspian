"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { estimatedTotal, lineSavings } from "../../../shared/cart/cart";
import { useCart } from "../../../shared/cart/use-cart";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";
import { Button } from "../../../shared/ui/button";
import { CheckoutControls } from "./checkout-controls";

export function CartContents({ onNavigate, checkoutSession }: { onNavigate?: () => void; checkoutSession?: number }) {
  const lines = useCart((cart) => cart.lines);
  const setQuantity = useCart((cart) => cart.setQuantity);
  const remove = useCart((cart) => cart.remove);
  const pathname = usePathname();
  const listRegion = useRef<HTMLDivElement>(null);
  const total = estimatedTotal(lines);
  const savings = lines.reduce((sum, line) => sum + lineSavings(line), 0);
  const inDrawer = onNavigate !== undefined;

  return (
    <div className={inDrawer ? "grid min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,auto)]" : "grid gap-6"}>
      <div ref={listRegion} tabIndex={inDrawer && lines.length > 0 ? 0 : -1}
        role={inDrawer ? "region" : undefined} aria-label={inDrawer ? "Contenido del carrito" : undefined}
        className={inDrawer ? "min-h-0 overflow-y-auto overscroll-contain px-4 outline-offset-[-2px] focus-visible:outline-primary sm:px-6" : undefined}>
        {lines.length === 0 ? (
          <div className="grid min-h-full content-center justify-items-center gap-3 px-2 py-10 text-center">
            <p role="status" className="theme-heading text-xl">Tu carrito está vacío</p>
            <p className="text-sm text-muted-foreground">Todavía no agregaste productos.</p>
            <Link href="/catalogo" onNavigate={onNavigate} scroll={pathname !== "/catalogo"}
              className="ui-button mt-2 inline-flex min-h-11 items-center px-4 py-2">Explorar catálogo</Link>
          </div>
        ) : (
          <ul aria-label="Productos del carrito" className="divide-y divide-border">
            {lines.map((line) => {
              const label = line.variantName ? `${line.productName}, ${line.variantName}` : line.productName;
              return (
                <li key={line.variantId} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-4">
                  <div className="relative aspect-square overflow-hidden rounded-card border border-border bg-muted">
                    {line.imageId ? <Image src={`/media/${line.imageId}`} alt="" fill unoptimized
                      sizes="(min-width: 640px) 88px, 72px" className="object-cover" />
                      : <span className="grid h-full place-items-center px-1 text-center text-xs text-muted-foreground">Sin imagen</span>}
                  </div>
                  <div className="grid min-w-0 content-start gap-2">
                    <div className="grid gap-1">
                      <p className="font-semibold leading-snug [overflow-wrap:anywhere]">
                        <Link href={`/catalogo/${line.productId ?? line.slug}`} onNavigate={onNavigate}
                          scroll={pathname !== `/catalogo/${line.productId ?? line.slug}`} className="ui-link">{line.productName}</Link>
                      </p>
                      {line.variantName && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{line.variantName}</p>}
                      <p className="flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
                        {line.originalUnitPriceCents !== undefined && lineSavings(line) > 0 &&
                          <span className="text-muted-foreground"><span className="sr-only">Antes </span>
                            <del>{formatCatalogPrice(line.originalUnitPriceCents)}</del>
                          </span>}
                        <span className="font-semibold">{formatCatalogPrice(line.unitPriceCents)}</span>
                        <span className="text-muted-foreground">por unidad</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                      <div className="inline-flex items-center rounded-control border border-input">
                        <Button variant="secondary" className="border-0! px-0! aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
                          aria-label={`Restar una unidad de ${label}`} aria-disabled={line.quantity <= 1}
                          onClick={() => {
                            if (line.quantity > 1) setQuantity(line.variantId, line.quantity - 1);
                          }}>−</Button>
                        <output aria-label={`Cantidad de ${label}`} className="min-w-6 text-center text-sm tabular-nums">{line.quantity}</output>
                        <Button variant="secondary" className="border-0! px-0!"
                          aria-label={`Sumar una unidad de ${label}`}
                          onClick={() => setQuantity(line.variantId, line.quantity + 1)}>+</Button>
                      </div>
                      <button type="button" className="ui-link min-h-11 text-sm" aria-label={`Quitar ${label} del carrito`}
                        onClick={() => {
                          listRegion.current?.focus({ preventScroll: true });
                          remove(line.variantId);
                        }}>Quitar</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {lines.length > 0 && (
        <section aria-label="Resumen del pedido"
          className="grid min-h-0 gap-3 overflow-y-auto overscroll-contain border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-4 sm:pb-5">
          <dl className="grid gap-1.5 text-sm tabular-nums" aria-live="polite">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt><dd>{formatCatalogPrice(total + savings)}</dd>
            </div>
            {savings > 0 && <div className="flex justify-between gap-4 text-muted-foreground">
              <dt>Ahorro total</dt><dd>−{formatCatalogPrice(savings)}</dd>
            </div>}
            <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-semibold">
              <dt>Total estimado</dt><dd>{formatCatalogPrice(total)}</dd>
            </div>
          </dl>
          <p className="text-sm text-muted-foreground">El envío se coordina por WhatsApp.</p>
          <CheckoutControls key={checkoutSession} lines={lines} onEmpty={() => listRegion.current?.focus({ preventScroll: true })} />
        </section>
      )}
    </div>
  );
}
