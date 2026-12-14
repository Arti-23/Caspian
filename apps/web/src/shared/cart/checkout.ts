import type { CartLine } from "./cart";
import { formatCatalogPrice } from "../catalog/product-selection.ts";

type CheckoutRequest = Pick<CartLine, "variantId" | "quantity" | "unitPriceCents" | "originalUnitPriceCents">;
export type CheckoutQuote = {
  variant_id: string;
  slug: string;
  product_name: string;
  variant_name: string | null;
  price_cents: number;
  original_price_cents?: number;
  available: boolean;
};

export type CheckoutResult =
  | { status: "error"; message: string }
  | { status: "changed"; lines: CartLine[] }
  | { status: "ready"; url: string };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

export function parseCheckoutRequest(input: unknown): CheckoutRequest[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 500) return null;
  const variantIds = new Set<string>();
  const lines: CheckoutRequest[] = [];
  for (const item of input) {
    if (!item || typeof item.variantId !== "string" || !uuidPattern.test(item.variantId) ||
      !Number.isSafeInteger(item.quantity) || item.quantity < 1 ||
      !Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents < 0) return null;
    const variantId = item.variantId.toLowerCase();
    if (variantIds.has(variantId)) return null;
    variantIds.add(variantId);
    const original = item.originalUnitPriceCents;
    if (original !== undefined && (!Number.isSafeInteger(original) || original < item.unitPriceCents)) return null;
    lines.push({ variantId, quantity: item.quantity, unitPriceCents: item.unitPriceCents,
      ...(original !== undefined && { originalUnitPriceCents: original }) });
  }
  return lines;
}

export function checkoutResult(request: CheckoutRequest[], quotes: CheckoutQuote[], whatsapp: string | null): CheckoutResult {
  const byId = new Map(quotes.map((quote) => [quote.variant_id, quote]));
  const lines = request.flatMap((item): CartLine[] => {
    const quote = byId.get(item.variantId);
    if (!quote?.available) return [];
    return [{ variantId: item.variantId, quantity: item.quantity, slug: quote.slug, productName: quote.product_name,
      variantName: quote.variant_name, unitPriceCents: quote.price_cents,
      ...(quote.original_price_cents !== undefined && quote.original_price_cents > quote.price_cents &&
        { originalUnitPriceCents: quote.original_price_cents }) }];
  });
  const total = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  if (!Number.isSafeInteger(total)) return { status: "error", message: "Reducí las cantidades para continuar." };
  if (lines.length !== request.length || lines.some((line, index) => {
    const previous = request[index];
    return line.unitPriceCents !== previous.unitPriceCents ||
      (previous.originalUnitPriceCents !== undefined &&
        (line.originalUnitPriceCents ?? line.unitPriceCents) !== previous.originalUnitPriceCents);
  })) {
    return { status: "changed", lines };
  }
  if (!whatsapp || !/^[1-9][0-9]{7,14}$/u.test(whatsapp)) {
    return { status: "error", message: "La tienda todavía no tiene un número de WhatsApp configurado." };
  }

  const items = lines.map((line) => {
    const name = [line.productName, line.variantName].filter(Boolean).join(" · ").replace(/\s+/gu, " ").trim();
    return `- ${line.quantity} × ${name} — ${formatCatalogPrice(line.unitPriceCents * line.quantity)}`;
  });
  const message = ["Hola, me gustaría consultar por estos productos:", ...items, "",
    `Total estimado: ${formatCatalogPrice(total)} (sujeto a confirmación).`, "Coordinamos la entrega por acá."].join("\n");
  return { status: "ready", url: `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}` };
}
