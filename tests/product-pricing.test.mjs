import assert from "node:assert/strict";
import { test } from "node:test";
import { attributeGroups, parseAttributeDisplay } from "../apps/web/src/shared/catalog/attribute-display.ts";
import { blankVariant, inspectAttributeDrafts, reconcileVariants } from "../apps/web/src/shared/catalog/product-combinations.ts";
import { priceCents } from "../apps/web/src/shared/catalog/management-form.ts";
import {
  affectsPrice, inheritSharedPrices, pricesAgree, setSharedPrice, sharedPricing, withPriceRules,
} from "../apps/web/src/shared/catalog/product-pricing.ts";

function draft(key, kind, values) {
  return { uid: key, key, kind, options: values.map((value) => ({ uid: value, value })) };
}

function generate(groups, rows = [blankVariant(0)]) {
  const plan = inspectAttributeDrafts(groups);
  assert.equal(plan.error, undefined);
  return reconcileVariants(groups, plan.combinations, rows, false);
}

function example() {
  return generate([draft("Color", "color", ["Rojo", "Azul"]), draft("Tamaño", "dimensions", ["40x30", "50x30", "20x20"])]);
}

const stored = (rows) => rows.map(({ attributes, price }) => ({ attributes, price_cents: priceCents(price) }));

test("los atributos nuevos cobran por tamaño o talle y respetan la elección explícita", () => {
  assert.equal(affectsPrice({ key: "Tela", kind: "color" }), false);
  assert.equal(affectsPrice({ key: "Estampado", kind: "pattern" }), false);
  for (const [key, kind] of [["Tamaño", "text"], [" TALLE ", "text"], ["Ancho", "dimensions"], ["Número", "size"]]) {
    assert.equal(affectsPrice({ key, kind }), true);
    assert.equal(affectsPrice({ key, kind, affectsPrice: false }), false);
  }
  assert.equal(affectsPrice({ key: "Color", kind: "color", affectsPrice: true }), true);
});

test("seis variantes conservan sus datos al editar los tres precios por tamaño", () => {
  const { groups, rows } = example();
  Object.assign(rows[0], { photo: "primera", id: "az", enabled: false, specifics: "forro: tela" });
  const { fields, axes } = sharedPricing(groups, rows);
  assert.equal(rows.length, 6);
  assert.deepEqual(axes, ["Tamaño"]);
  assert.deepEqual(fields.map(({ label }) => label), ["40x30", "50x30", "20x20"]);
  const priced = setSharedPrice(rows, fields[0].keys, "9299,50");
  assert.deepEqual(priced[0], { ...rows[0], price: "9299,50" });
  assert.deepEqual(priced.map(({ price }) => price), ["9299,50", "", "", "9299,50", "", ""]);
  const bulk = setSharedPrice(priced, fields.slice(1).flatMap(({ keys }) => keys), "11200");
  assert.deepEqual(bulk.map(({ price }) => price), ["9299,50", "11200", "11200", "9299,50", "11200", "11200"]);
  assert.deepEqual(sharedPricing(groups, bulk.reverse()).fields.map(({ label }) => label), fields.map(({ label }) => label));
});

test("un color nuevo hereda el precio de cada medida incluso al renombrarla y reordenar", () => {
  const { groups, rows } = example();
  rows.forEach((row, index) => { row.price = ["400", "700", "900"][index % 3]; });
  groups[0].options.unshift({ uid: "otro", value: "Blanco" });
  groups[1].options.reverse();
  groups[1].options[0].value = "30x30";
  const updated = generate(groups, rows);
  assert.deepEqual(updated.rows.slice(0, 3).map(({ price }) => price), ["900", "700", "400"]);
  assert.equal(updated.rows[0].attributes.tamaño, "30x30");
  assert.equal(updated.rows.length, 9);
});

test("un solo precio si ningún atributo influye, combinaciones independientes si todos influyen", () => {
  const { groups, rows } = example();
  assert.equal(sharedPricing([], rows), undefined);
  groups[1].affectsPrice = false;
  const one = sharedPricing(groups, rows);
  assert.equal(one.fields.length, 1);
  assert.equal(one.fields[0].keys.length, 6);
  groups[0].affectsPrice = true;
  assert.equal(sharedPricing(groups, rows).fields.length, 2);
  groups[1].affectsPrice = true;
  assert.equal(sharedPricing(groups, rows), undefined);
  const extra = generate([...groups, draft("Estampado", "pattern", ["Flores", "Rayas"])], rows);
  assert.equal(sharedPricing(extra.groups, extra.rows).fields.length, 6);
  assert.equal(extra.rows.length, 12);
});

test("unificar importes diferentes requiere una elección y los centavos equivalentes no generan conflicto", () => {
  const { groups, rows } = example();
  groups[0].affectsPrice = false;
  groups[1].affectsPrice = true;
  rows[0].price = "10";
  rows[3].price = "11,50";
  rows[1].price = "15,5";
  rows[4].price = "15.50";
  rows[2].price = "0";
  const synced = inheritSharedPrices(groups, rows);
  assert.equal(synced[5].price, "0");
  const { fields } = sharedPricing(groups, synced);
  assert.deepEqual(fields[0].conflicts, ["10", "11,50"]);
  assert.equal(fields[0].value, "");
  assert.equal(fields[1].conflicts.length, 0);
  assert.equal(pricesAgree(groups, stored(synced)), false);
  const resolved = setSharedPrice(synced, fields[0].keys, "11,50");
  resolved[0].attributes.forro = "Lino";
  assert.equal(pricesAgree(groups, stored(resolved)), true);
  assert.equal(sharedPricing(groups, resolved).fields[0].value, "11,50");
});

test("el guardado conserva reglas explícitas y evita cambiar precios de productos anteriores", () => {
  const { groups, rows } = example();
  const display = groups.map((group) => ({ ...group, key: group.key.toLowerCase(), affectsPrice: group.kind === "color" }));
  const config = parseAttributeDisplay(JSON.stringify(display), []);
  const variants = rows.map((row) => ({ ...row, price: row.attributes.color === "Rojo" ? "15" : "30" }));
  const restored = withPriceRules(attributeGroups(variants, config), variants);
  assert.deepEqual(restored.map(affectsPrice), [true, false]);
  assert.deepEqual(withPriceRules(groups, variants).map(affectsPrice), [true, true]);
  const uniform = variants.map((variant) => ({ ...variant, price: "30" }));
  assert.deepEqual(withPriceRules(groups, uniform).map(affectsPrice), [false, true]);
  assert.deepEqual(withPriceRules(restored, uniform).map(affectsPrice), [true, false]);
  display[0].affectsPrice = "false";
  assert.equal(parseAttributeDisplay(JSON.stringify(display), []), null);
});
