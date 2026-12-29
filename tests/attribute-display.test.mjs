import assert from "node:assert/strict";
import { test } from "node:test";
import { attributeGroups, parseAttributeDisplay } from "../apps/web/src/shared/catalog/attribute-display.ts";

test("conserva el orden configurado y omite valores sin variantes", () => {
  const variants = [{ attributes: { color: "Natural" } }, { attributes: { color: "Rosa" } }];
  const configured = [{ key: "color", label: "Tela", kind: "color", options: [
    { value: "Rosa", swatch: "#884850", description: "Rosa viejo" }, { value: "Azul" },
  ] }];
  const [group] = attributeGroups(variants, configured);
  assert.equal(group.label, "Tela");
  assert.deepEqual(group.options, [configured[0].options[0], { value: "Natural" }]);
});

test("acepta fotos del producto y rechaza fotos ajenas y colores inválidos", () => {
  const data = (option) => JSON.stringify([{ key: "estampado", kind: "pattern", options: [{ value: "Flores", ...option }] }]);
  assert.equal(parseAttributeDisplay(data({ imageId: "foto-ajena" }), ["foto-local"]), null);
  assert.equal(parseAttributeDisplay(data({ swatch: "invalid" }), []), null);
  assert.equal(parseAttributeDisplay(data({ imageId: "foto-local" }), ["foto-local"])[0].options[0].imageId, "foto-local");
});

test("los productos anteriores sin configuración visual conservan sus opciones", () => {
  assert.deepEqual(attributeGroups([{ attributes: { color: "Rosa" } }], null)[0].options, [{ value: "Rosa" }]);
});
