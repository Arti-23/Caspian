import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCatalogPrice, selectedProductVariant } from "../apps/web/src/shared/catalog/product-selection.ts";

test("usa el precio mínimo del catálogo y conserva la selección explícita", () => {
  const options = [
    { id: "blue", available: false, price_cents: 800 },
    { id: "green", available: true, price_cents: 2000 },
    { id: "natural", available: true, price_cents: 1000 },
  ];
  assert.equal(selectedProductVariant(options).id, "natural");
  assert.equal(selectedProductVariant(options, "blue").id, "blue");
  assert.equal(selectedProductVariant(options, "removed").id, "natural");
  assert.equal(selectedProductVariant(options.map((option) => ({ ...option, available: false }))).id, "blue");
  assert.equal(selectedProductVariant([]), undefined);
  assert.match(formatCatalogPrice(1100000), /11\.000,00/u);
});
