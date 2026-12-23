import assert from "node:assert/strict";
import { test } from "node:test";
import { createCart } from "../apps/web/src/shared/cart/cart.ts";
import { storefrontMediaPath, storefrontSelection, storefrontVariantLabel } from "../apps/web/src/shared/catalog/storefront-products.ts";

test("the storefront uses published measurements when supplied and falls back to the variant name", () => {
  const variant = { id: "first", name: "Mediano", is_default: false, available: true, price_cents: 100, original_price_cents: 100 };
  assert.equal(storefrontVariantLabel({ ...variant, attributes: { Tamaño: "20 × 15 cm" } }), "20 × 15 cm");
  assert.equal(storefrontVariantLabel({ ...variant, attributes: { Tamaño: "M" } }), "Mediano");
  assert.equal(storefrontVariantLabel({ ...variant, attributes: { Color: "Rosa" } }), "Mediano");
  const options = [{ ...variant, id: "out", available: false }, variant, { ...variant, id: "cheaper", price_cents: 50 }];
  assert.equal(storefrontSelection(options)?.id, "first");
  assert.equal(storefrontSelection(options, "out")?.id, "out");
  assert.equal(storefrontMediaPath({ id: "asset-1" }), "/media/asset-1");
});

test("a quantity selected in the storefront is added atomically to the persistent cart", () => {
  const cart = createCart({ getItem: () => null, setItem: () => {}, removeItem: () => {} });
  const line = { variantId: "first", slug: "neceser", productName: "Neceser", variantName: null, unitPriceCents: 100 };
  assert.equal(cart.getState().add(line, 0), false);
  assert.equal(cart.getState().add(line, Number.MAX_SAFE_INTEGER), false);
  assert.equal(cart.getState().lines.length, 0);
  assert.equal(cart.getState().add(line, 2), true);
  assert.equal(cart.getState().add(line), true);
  assert.equal(cart.getState().lines[0]?.quantity, 3);
});
