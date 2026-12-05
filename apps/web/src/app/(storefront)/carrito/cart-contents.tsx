"use client";

import { estimatedTotal } from "../../../shared/cart/cart";
import { useCart } from "../../../shared/cart/use-cart";
import { formatCatalogPrice } from "../../../shared/catalog/product-selection";
import { Button } from "../../../shared/ui/button";
import { Card } from "../../../shared/ui/card";
import { TextLink } from "../../../shared/ui/text-link";
import { CheckoutControls } from "./checkout-controls";

export function CartContents() {
  const lines = useCart((cart) => cart.lines);
  const setQuantity = useCart((cart) => cart.setQuantity);
  const remove = useCart((cart) => cart.remove);

  if (!lines.length) return <p role="status">Tu carrito está vacío.</p>;

  return (
    <>
      <ul className="grid gap-4">
        {lines.map((line) => {
          const label = line.variantName ? `${line.productName}, ${line.variantName}` : line.productName;
          return (
            <li key={line.variantId}>
              <Card className="grid gap-3">
                <h2 className="text-xl font-semibold"><TextLink href={`/catalogo/${line.slug}`}>{line.productName}</TextLink></h2>
                {line.variantName && <p>{line.variantName}</p>}
                <p>Precio unitario {formatCatalogPrice(line.unitPriceCents)}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" aria-label={`Restar una unidad de ${label}`} disabled={line.quantity <= 1}
                    onClick={() => setQuantity(line.variantId, line.quantity - 1)}>−</Button>
                  <output aria-label={`Cantidad de ${label}`} className="px-2">{line.quantity}</output>
                  <Button variant="secondary" aria-label={`Sumar una unidad de ${label}`}
                    onClick={() => setQuantity(line.variantId, line.quantity + 1)}>+</Button>
                  <Button variant="secondary" aria-label={`Quitar ${label} del carrito`} onClick={() => remove(line.variantId)}>Quitar</Button>
                </div>
                <p>Subtotal {formatCatalogPrice(line.unitPriceCents * line.quantity)}</p>
              </Card>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="text-xl font-semibold">Total estimado {formatCatalogPrice(estimatedTotal(lines))}</p>
      <CheckoutControls lines={lines} />
    </>
  );
}
