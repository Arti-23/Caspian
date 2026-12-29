import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultHeroCopy, legacyHeroCopy, parseHeroCopy } from "../apps/web/src/shared/catalog/hero-copy.ts";

test("los textos opcionales del hero pueden ocultarse", () => {
  const copy = { ...defaultHeroCopy, eyebrow: "", stitched: "", note: "", description: "" };
  assert.deepEqual(parseHeroCopy({ ...copy, title: " Hecho " }), copy);
});

test("exige título y botón, valida límites y descarta campos extra", () => {
  for (const invalid of [{ title: " " }, { button: "" }, { note: 2 }, { stitched: "a".repeat(17) }]) {
    assert.equal(parseHeroCopy({ ...defaultHeroCopy, ...invalid }), null);
  }
  assert.deepEqual(parseHeroCopy({ ...defaultHeroCopy, other: "x" }), defaultHeroCopy);
});

test("conserva la portada previa mientras falta la migración", () => {
  assert.deepEqual(legacyHeroCopy({ heading: "Colección de muestra", description: null }), defaultHeroCopy);
  assert.deepEqual(legacyHeroCopy({ heading: "Mi taller", description: "Hola" }),
    { ...defaultHeroCopy, title: "Mi taller", stitched: "", description: "Hola" });
});

test("normaliza los saltos de línea de formularios sin marcar cambios pendientes", () => {
  const note = defaultHeroCopy.note.replace("\n", "\r\n");
  assert.deepEqual(parseHeroCopy({ ...defaultHeroCopy, note }), defaultHeroCopy);
});
