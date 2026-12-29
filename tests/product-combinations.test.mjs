import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankVariant, buildProductCombinations, generateProductCombinations, inspectAttributeDrafts, optionSignature,
  reconcileVariants,
} from "../apps/web/src/shared/catalog/product-combinations.ts";

test("genera cada combinación y conserva la identidad al reordenar atributos", () => {
  const combinations = generateProductCombinations("Color: Azul, Crudo\nTamaño: 30, 40, 50".replace("\\n", "\n"));
  assert.equal(combinations.length, 6);
  assert.deepEqual(combinations[0], { color: "Azul", tamaño: "30" });
  assert.equal(optionSignature(combinations[0]), optionSignature({ tamaño: "30", color: "Azul" }));
});

test("rechaza ejes repetidos, opciones vacías y matrices demasiado grandes", () => {
  assert.equal(generateProductCombinations("color: rosa\ncolor: crudo"), null);
  assert.equal(generateProductCombinations("color: rosa, "), null);
  const values = Array.from({ length: 10 }, (_, i) => i).join(",");
  assert.equal(generateProductCombinations("a: " + values + "\nb: " + values), null);
});

test("las opciones estructuradas permiten escribir valores con comas", () => {
  assert.deepEqual(buildProductCombinations([
    { key: " Estampado ", options: [{ value: "Rosa, verde y crudo" }] },
    { key: "Medida", options: [{ value: "40 cm" }, { value: "50 cm" }] },
  ]), [
    { estampado: "Rosa, verde y crudo", medida: "40 cm" },
    { estampado: "Rosa, verde y crudo", medida: "50 cm" },
  ]);
});

function draft(key, values) {
  return { uid: key, key, kind: "text", options: values.map((value, index) => ({ uid: key + index, value })) };
}

function update(groups, rows = [blankVariant(0)], simple = false) {
  const plan = inspectAttributeDrafts(groups);
  assert.equal(plan.error, undefined);
  return reconcileVariants(groups, plan.combinations, rows, simple);
}

test("el campo vacío que abre Enter no bloquea dos colores por tres medidas", () => {
  const groups = [draft("Color", ["rojo", "azul", " "]), draft("Tamaño", ["40x30", "50x30", "20x20"])];
  const { rows, groups: synced } = update(groups, [{ ...blankVariant(0), price: "12500" }], true);
  assert.equal(rows.length, 6);
  assert.equal(rows[5].name, "azul · 20x20");
  assert.ok(rows.every(({ price }) => price === "12500"));
  assert.equal(new Set(rows.map(({ key }) => key)).size, 6);
  synced[0].options[1].value = " ";
  assert.equal(inspectAttributeDrafts(synced).error.option, 1);
});

test("el editor identifica el campo repetido, los atributos incompletos y el límite de combinaciones", () => {
  const group = draft("Estampado", ["rojo", "", " rojo "]);
  assert.equal(inspectAttributeDrafts([group]).error.option, 2);
  assert.equal(inspectAttributeDrafts([draft("Talle", [""])]).error.group, 0);
  assert.equal(inspectAttributeDrafts([draft("Talle", ["S"]), draft(" talle ", ["M"])]).error.group, 1);
  assert.equal(inspectAttributeDrafts([draft(" ", ["S"])]).error.group, 0);
  const options = Array.from({ length: 10 }, (_, i) => String(i));
  const large = inspectAttributeDrafts([draft("Color", options), draft("Medida", options)]);
  assert.match(large.error.message, /100.*99/);
  const unfinished = draft("Color", ["rojo", ""]);
  unfinished.options[1].swatch = "#ffcc33";
  assert.equal(inspectAttributeDrafts([unfinished]).error.option, 1);
});

test("renombrar y ordenar opciones conserva precios, fotos e identidad y respeta nombres personalizados", () => {
  const plan = update([draft("Color", ["rojo", "azul"]), draft("Talle", ["S", "M"])]);
  Object.assign(plan.rows[0], { id: "original", price: "10500", enabled: false, photo: "imagen", name: "Especial" });
  plan.rows[1].price = "12900";
  plan.groups[0].options.reverse();
  plan.groups[0].options[1].value = "coral";
  plan.groups[1].key = "Tamaño";
  const changed = update(plan.groups, plan.rows);
  assert.deepEqual(changed.rows[2], { ...plan.rows[0], attributes: { color: "coral", tamaño: "S" } });
  assert.equal(changed.rows[3].name, "coral · M");
  assert.equal(changed.rows[3].price, "12900");
  assert.equal(changed.removed.length, 0);
});

test("al ampliar la matriz se conservan las variantes anteriores, incluidas las omitidas a propósito", () => {
  const plan = update([draft("Color", ["rojo", "azul"])]);
  plan.rows[0].price = "15500";
  const longer = update([...plan.groups, draft("Talle", ["S", "M"])], plan.rows);
  assert.equal(longer.rows.length, 4);
  assert.equal(longer.rows[0].price, "15500");
  assert.equal(longer.rows[1].price, "15500");
  longer.rows.splice(1, 1);
  longer.groups[0].options.push({ uid: "verde", value: "verde" });
  const more = update(longer.groups, longer.rows);
  assert.deepEqual(more.rows.map(({ name }) => name), ["rojo · S", "azul · S", "azul · M", "verde · S", "verde · M"]);
  more.groups[0].options.shift();
  const fewer = update(more.groups, more.rows);
  assert.equal(fewer.removed.length, 1);
  assert.equal(fewer.rows.length, 4);
});
