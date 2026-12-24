"use client";

import { useState, useTransition } from "react";
import type { CartLine } from "../../../shared/cart/cart";
import type { CheckoutResult } from "../../../shared/cart/checkout";
import { useCart } from "../../../shared/cart/use-cart";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";
import { Button } from "../../../shared/ui/button";
import { prepareCheckout } from "./checkout-action";

export function CheckoutControls({ lines, onEmpty }: { lines: CartLine[]; onEmpty: () => void }) {
  const [current, setCurrent] = useState<{ source: CartLine[]; result: CheckoutResult }>();
  const [pending, startTransition] = useTransition();
  const acceptQuote = useCart((cart) => cart.acceptQuote);
  const result = current?.source === lines ? current.result : undefined;

  function check(source: CartLine[]) {
    setCurrent(undefined);
    startTransition(async () => {
      try {
        const result = await prepareCheckout(source.map(({ variantId, quantity, unitPriceCents, originalUnitPriceCents }) => ({
          variantId, quantity, unitPriceCents, originalUnitPriceCents: originalUnitPriceCents ?? unitPriceCents,
        })));
        setCurrent({ source, result });
      } catch {
        setCurrent({ source, result: { status: "error", message: "No pudimos revisar el carrito. Intentá de nuevo." } });
      }
    });
  }

  if (result?.status === "changed") {
    const byId = new Map(result.lines.map((line) => [line.variantId, line]));
    return (
      <section aria-label="Cambios en el carrito" className="grid gap-3">
        <p role="status">Actualizamos el carrito con los precios y productos publicados. Revisá los cambios para continuar.</p>
        <ul className="max-h-24 list-inside list-disc overflow-y-auto overscroll-contain text-sm" tabIndex={0} aria-label="Productos con cambios">
          {lines.map((line) => {
            const updated = byId.get(line.variantId);
            const amountChanged = updated?.unitPriceCents !== line.unitPriceCents;
            const oldOriginal = line.originalUnitPriceCents ?? line.unitPriceCents;
            const newOriginal = updated?.originalUnitPriceCents ?? updated?.unitPriceCents;
            if (!amountChanged && newOriginal === oldOriginal) return null;
            return (
              <li key={line.variantId}>
                {[line.productName, line.variantName].filter(Boolean).join(" · ")}{" "}
                {!updated ? "Ya no está disponible." : amountChanged
                  ? `Pasó de ${formatCatalogPrice(line.unitPriceCents)} a ${formatCatalogPrice(updated.unitPriceCents)} por unidad.`
                  : "Se actualizó el descuento."}
              </li>
            );
          })}
        </ul>
        <Button onClick={() => {
          if (!result.lines.length) onEmpty();
          const updated = acceptQuote(result.lines);
          if (updated.length) check(updated);
        }}>Aplicar cambios al carrito</Button>
      </section>
    );
  }

  if (result?.status === "ready") {
    const message = new URL(result.url).searchParams.get("text");
    return (
      <div className="grid gap-3">
        <p role="status" className="font-semibold">Vista previa de WhatsApp</p>
        {message && <p className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-control bg-muted p-3 text-sm"
          tabIndex={0} aria-label="Mensaje del pedido">{message}</p>}
        <a href={result.url} className="ui-button inline-flex min-h-11 items-center justify-center px-4 py-2"
          target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
        <Button variant="secondary" onClick={() => setCurrent(undefined)}>Volver al carrito</Button>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {result?.status === "error" && <p role="status">{result.message}</p>}
      <Button disabled={pending} onClick={() => check(lines)}>
        {pending ? "Revisando carrito…" : "Vista previa de WhatsApp"}
      </Button>
    </div>
  );
}
