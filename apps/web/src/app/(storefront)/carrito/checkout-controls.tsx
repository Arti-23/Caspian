"use client";

import { useState, useTransition } from "react";
import type { CartLine } from "../../../shared/cart/cart";
import type { CheckoutResult } from "../../../shared/cart/checkout";
import { useCart } from "../../../shared/cart/use-cart";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";
import { Button } from "../../../shared/ui/button";
import { TextLink } from "../../../shared/ui/text-link";
import { prepareCheckout } from "./checkout-action";

export function CheckoutControls({ lines }: { lines: CartLine[] }) {
  const [current, setCurrent] = useState<{ source: CartLine[]; result: CheckoutResult }>();
  const [pending, startTransition] = useTransition();
  const acceptQuote = useCart((cart) => cart.acceptQuote);
  const result = current?.source === lines ? current.result : undefined;

  function check(source: CartLine[]) {
    setCurrent(undefined);
    startTransition(async () => {
      try {
        const result = await prepareCheckout(source.map(({ variantId, quantity, unitPriceCents }) => ({
          variantId, quantity, unitPriceCents,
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
        <p role="status">Cambió el precio o la disponibilidad de algunos productos. Revisá los cambios para continuar.</p>
        <ul className="list-inside list-disc">
          {lines.map((line) => {
            const updated = byId.get(line.variantId);
            if (updated?.unitPriceCents === line.unitPriceCents) return null;
            return (
              <li key={line.variantId}>
                {[line.productName, line.variantName].filter(Boolean).join(" · ")}{" "}
                {updated ? `Pasó de ${formatCatalogPrice(line.unitPriceCents)} a ${formatCatalogPrice(updated.unitPriceCents)} por unidad.` : "Ya no está disponible."}
              </li>
            );
          })}
        </ul>
        <Button className="w-fit" onClick={() => {
          acceptQuote(result.lines);
          if (result.lines.length) check(result.lines);
        }}>Aplicar cambios al carrito</Button>
      </section>
    );
  }

  if (result?.status === "ready") {
    return <TextLink href={result.url} className="inline-flex min-h-11 w-fit items-center">Abrir WhatsApp para consultar</TextLink>;
  }

  return (
    <div className="grid gap-3">
      {result?.status === "error" && <p role="status">{result.message}</p>}
      <Button className="w-fit" disabled={pending} onClick={() => check(lines)}>
        {pending ? "Revisando carrito…" : "Preparar consulta por WhatsApp"}
      </Button>
    </div>
  );
}
