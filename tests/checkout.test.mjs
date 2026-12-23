import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutResult, parseCheckoutRequest } from "../apps/web/src/shared/cart/checkout.ts";

const natural = { variantId: "20000000-0000-4000-8000-000000000001", quantity: 2, unitPriceCents: 1250000 };
const black = { ...natural, variantId: "20000000-0000-4000-8000-000000000002" };
const quote = { variant_id: natural.variantId, slug: "bolsa", product_name: "Bolsa & lienzo", variant_name: "Natural", price_cents: 1100000, available: true };
const phone = "5491100000000";

test("valida cantidades, identificadores y variantes únicas en la entrada del comprador", () => {
  assert.deepEqual(parseCheckoutRequest([{ ...natural, productName: "Ignorado" }]), [natural]);
  assert.equal(parseCheckoutRequest([natural, { ...natural, quantity: 1 }]), null);
  assert.equal(parseCheckoutRequest([{ ...natural, variantId: "no es un uuid" }]), null);
  assert.equal(parseCheckoutRequest([{ ...natural, quantity: 0 }]), null);
});

test("un cambio de precio o disponibilidad devuelve el carrito actualizado sin generar un enlace", () => {
  const result = checkoutResult([natural, black], [quote, { ...quote, variant_id: black.variantId, available: false }], phone);
  assert.equal(result.status, "changed");
  assert.equal(result.url, undefined);
  assert.deepEqual(result.lines.map(({ variantId, quantity, unitPriceCents }) => ({ variantId, quantity, unitPriceCents })),
    [{ ...natural, unitPriceCents: 1100000 }]);
  assert.deepEqual(checkoutResult([black], [], phone), { status: "changed", lines: [] });
});

test("la cotización conserva el precio original vigente y detecta cambios en el descuento", () => {
  const request = { ...natural, unitPriceCents: 1100000, originalUnitPriceCents: 1300000 };
  const current = { ...quote, original_price_cents: 1500000 };
  const result = checkoutResult([request], [current], phone);
  assert.equal(result.status, "changed");
  assert.equal(result.lines[0].originalUnitPriceCents, 1500000);
  assert.equal(checkoutResult([result.lines[0]], [current], phone).status, "ready");
  const removed = checkoutResult([result.lines[0]], [{ ...current, price_cents: 1500000 }], phone);
  assert.equal(removed.status, "changed");
  assert.equal(removed.lines[0].originalUnitPriceCents, undefined);
});

test("el enlace codifica nombres, cantidades y total revalidados por el servidor", () => {
  const confirmed = [{ ...natural, unitPriceCents: quote.price_cents, productName: "Dato del navegador" }];
  assert.equal(checkoutResult(confirmed, [quote], null).status, "error");
  const response = checkoutResult(confirmed, [quote], phone);
  assert.equal(response.status, "ready");
  const url = new URL(response.url);
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, `/${phone}`);
  assert.deepEqual([...url.searchParams.keys()], ["text"]);
  assert.match(url.searchParams.get("text"), /2 × Bolsa & lienzo · Natural.*22\.000,00/u);
  assert.match(url.searchParams.get("text"), /Total estimado: .*22\.000,00 .*sujeto a confirmación/u);
  assert.doesNotMatch(url.searchParams.get("text"), /Dato del navegador/u);
});
