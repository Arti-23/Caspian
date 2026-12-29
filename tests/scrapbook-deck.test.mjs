import assert from "node:assert/strict";
import { test } from "node:test";
import { replacePhoto, uniquePhotos } from "../apps/web/src/app/(storefront)/_components/scrapbook-deck.ts";

const photos = Array.from({ length: 9 }, (_, i) => ({ src: String(i), alt: "Foto " + i }));

test("portada conserva el orden y completa los nombres sin repetir imágenes", () => {
  assert.deepEqual(uniquePhotos([{ src: "2", alt: "" }, undefined, ...photos]),
    [photos[2], photos[0], photos[1], ...photos.slice(3)]);
});

test("cada recambio sustituye solo la posición solicitada y recicla la foto saliente", () => {
  let deck = photos;
  for (let i = 0; i < 30; i++) {
    const next = replacePhoto(deck, i % 4);
    assert.equal(next[i % 4], deck[4]);
    assert.equal(next.at(-1), deck[i % 4]);
    assert.equal(next.slice(0, 4).filter((item, j) => item !== deck[j]).length, 1);
    assert.equal(new Set(next).size, photos.length);
    deck = next;
  }
});

test("sin fotos de reserva se mantiene la composición", () => {
  for (let i = 0; i <= 4; i++) assert.deepEqual(replacePhoto(photos.slice(0, i), 0), photos.slice(0, i));
});
