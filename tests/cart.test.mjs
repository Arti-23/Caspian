import assert from "node:assert/strict";
import { test } from "node:test";
import { createCart, estimatedTotal } from "../apps/web/src/shared/cart/cart.ts";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

const natural = { variantId: "natural", slug: "bolsa", productName: "Bolsa", variantName: "Natural", unitPriceCents: 79900 };
const black = { ...natural, variantId: "black", variantName: "Negra", unitPriceCents: 99000 };

test("agrupa por variante, actualiza cantidades y calcula el total en centavos", () => {
  const store = createCart(memoryStorage());
  const { add, setQuantity, remove } = store.getState();
  assert.equal(add(natural), true);
  add({ ...natural, unitPriceCents: 79000 });
  add(black);
  assert.equal(estimatedTotal(store.getState().lines), 257000);
  setQuantity("black", 3);
  setQuantity("black", 0);
  setQuantity("black", 1.5);
  assert.equal(estimatedTotal(store.getState().lines), 455000);
  remove("natural");
  assert.deepEqual(store.getState().lines, [{ ...black, quantity: 3 }]);
});

test("restaura un carrito persistido y guarda las eliminaciones", () => {
  const storage = memoryStorage();
  createCart(storage).getState().add(natural);
  const reopened = createCart(storage);
  assert.deepEqual(reopened.getState().lines, [{ ...natural, quantity: 1 }]);
  reopened.getState().remove(natural.variantId);
  assert.deepEqual(createCart(storage).getState().lines, []);
});
