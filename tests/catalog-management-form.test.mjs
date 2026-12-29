import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProductForm, suggestProductSlug } from "../apps/web/src/shared/catalog/management-form.ts";

test("sugiere un slug de producto válido a partir del nombre", () => {
  assert.equal(suggestProductSlug(" ¡Bolsa de algodón — edición Ñandú! "), "bolsa-de-algodon-edicion-nandu");
  assert.equal(suggestProductSlug("xx-" + "a".repeat(200)).length, 120);
  assert.equal(suggestProductSlug("a".repeat(119) + " b"), "a".repeat(119));
  assert.equal(suggestProductSlug("🧵"), "");
});

function form(values) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("convierte precios y guarda la variante como disponible sin un control de stock", () => {
  const data = form({ name: "Neceser", mode: "simple", variantCount: "1",
    "variant-0-price": "1400,05", published: "on" });
  assert.deepEqual(parseProductForm(data).variants, [{
    id: null, name: "Estándar", attributes: {}, price_cents: 140005, available: true, commercial_enabled: true, photo_id: null,
  }]);
  data.set("variant-0-price", "-11");
  assert.equal(parseProductForm(data), undefined);
  data.set("variantCount", "0");
  data.set("mode", "variants");
  assert.equal(parseProductForm(data), undefined);
  data.delete("published");
  assert.deepEqual(parseProductForm(data).variants, []);
});

test("distingue variantes que se ofrecen de productos hechos a pedido", () => {
  const data = form({ name: "Bolsa", mode: "variants", variantCount: "1",
    "variant-0-name": "Rosa", "variant-0-price": "1400", "variant-0-offer": "disabled" });
  assert.equal(parseProductForm(data).variants[0].commercial_enabled, false);
  assert.equal(parseProductForm(data).variants[0].available, true);
  data.set("published", "on");
  assert.equal(parseProductForm(data), undefined);
  data.set("variant-0-offer", "enabled");
  assert.equal(parseProductForm(data).variants[0].commercial_enabled, true);
});
