import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogProductPath, productStructuredData, publicSiteOrigin, serializeStructuredData } from "../apps/web/src/shared/catalog/seo.ts";

test("construye URLs canónicas con el origen configurado y descarta rutas inválidas", () => {
  const origin = publicSiteOrigin("https://tienda.example");
  assert.equal(new URL(catalogProductPath("bolsa-natural"), origin).href, "https://tienda.example/catalogo/bolsa-natural");
  assert.equal(publicSiteOrigin("https://tienda.example/subpath"), undefined);
  assert.equal(publicSiteOrigin("https://user:password@tienda.example"), undefined);
  assert.equal(publicSiteOrigin("javascript:alert(1)"), undefined);
  assert.equal(catalogProductPath("../gestion"), undefined);
});

test("publica las ofertas vigentes en ARS y evita cerrar el script con texto del catálogo", () => {
  const product = {
    name: "Bolsa </script>", description: "", variants: [
      { name: "Natural", price_cents: 10900, available: true },
      { name: "Negra", price_cents: 11950, available: false },
    ],
  };
  const data = productStructuredData(product, new URL("https://tienda.example/catalogo/bolsa"));
  assert.deepEqual(data.offers.map(({ price, priceCurrency, availability }) => [price, priceCurrency, availability]), [
    ["109.00", "ARS", "https://schema.org/InStock"],
    ["119.50", "ARS", "https://schema.org/OutOfStock"],
  ]);
  const json = serializeStructuredData(data);
  assert.doesNotMatch(json, /<\/script>/u);
  assert.equal(JSON.parse(json).name, product.name);
});
