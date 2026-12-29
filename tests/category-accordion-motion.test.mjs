import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceExpansion } from "../apps/web/src/app/(storefront)/_components/category-accordion-motion.ts";

const closed = { position: 0, velocity: 0 };
const open = { position: 1, velocity: 0 };

test("la apertura se estabiliza sin rebote y no depende de la frecuencia de pantalla", () => {
  for (const fps of [30, 60, 120]) {
    let state = closed;
    for (let frame = 1; frame <= fps * 3; frame++) {
      const next = advanceExpansion(state, 1, 1 / fps);
      assert.ok(next.position >= state.position && next.position <= 1);
      if (frame === fps * 0.6) {
        assert.ok(Math.abs(next.position - advanceExpansion(closed, 1, 0.6).position) < 0.001);
      }
      state = next;
    }
    assert.deepEqual(state, open);
    assert.deepEqual(advanceExpansion(state, 0, 3), closed);
  }
});

test("cambiar de destino conserva la posición y la velocidad de la tarjeta en movimiento", () => {
  const moving = advanceExpansion(closed, 1, 0.12);
  const reversed = advanceExpansion(moving, 0, 0);
  assert.equal(reversed.position, moving.position);
  assert.ok(Math.abs(reversed.velocity - moving.velocity) < 1e-10);
  assert.ok(advanceExpansion(reversed, 0, 0.5).position < moving.position);
});

test("al pasar rápido entre categorías y salir, no se acumulan aperturas", () => {
  let cards = [open, closed, closed];
  for (const active of [1, 2, 1, 0, 2, 0, 1, -1]) {
    for (let frame = 0; frame < 5; frame++) {
      cards = cards.map((state, index) => advanceExpansion(state, index === active ? 1 : 0, 1 / 60));
      const total = cards.reduce((sum, card) => sum + card.position, 0);
      assert.ok(cards.every((card) => card.position >= 0 && card.position <= 1));
      if (active !== -1) assert.ok(Math.abs(total - 1) < 0.001);
    }
  }
  assert.deepEqual(cards.map((state) => advanceExpansion(state, 0, 3)), [closed, closed, closed]);
});
