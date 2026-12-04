import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProductForm } from "../apps/web/src/shared/catalog/management-form.ts";

function form(values) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("convierte precios en centavos, conserva disponibilidad y valida publicación", () => {
  const data = form({ name: "Neceser", slug: "neceser", mode: "simple", variantCount: "1",
    "variant-0-price": "1400,05", "variant-0-available": "on", published: "on" });
  assert.deepEqual(parseProductForm(data).variants, [{
    id: null, name: "Estándar", attributes: {}, price_cents: 140005, available: true,
  }]);
  data.set("variant-0-price", "-11");
  assert.equal(parseProductForm(data), undefined);
  data.set("variantCount", "0");
  data.set("mode", "variants");
  assert.equal(parseProductForm(data), undefined);
  data.delete("published");
  assert.deepEqual(parseProductForm(data).variants, []);
});
