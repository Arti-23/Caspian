import assert from "node:assert/strict";
import { test } from "node:test";
import { homepageTitleLimit, parseHomepageTitle } from "../apps/web/src/shared/catalog/homepage-titles.ts";

test("normaliza títulos de portada y conserva acentos", () => {
  assert.equal(parseHomepageTitle("  Categorías para regalar  "), "Categorías para regalar");
});

test("rechaza títulos vacíos, ausentes o mayores al límite", () => {
  assert.equal(parseHomepageTitle("  "), null);
  assert.equal(parseHomepageTitle(null), null);
  assert.equal(parseHomepageTitle("a".repeat(homepageTitleLimit + 1)), null);
  assert.ok(parseHomepageTitle("a".repeat(homepageTitleLimit)));
});
