import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogFilters, catalogPageLink } from "../apps/web/src/shared/catalog/public-filters.ts";

test("normaliza los filtros y conserva sus valores al avanzar de página", () => {
  const filters = catalogFilters({ q: " Azul & lino ", categoria: "cartucheras", disponibles: "1", orden: "price-low", pagina: "2" });
  assert.deepEqual(filters, { query: "Azul & lino", category: "cartucheras", available: true, order: "price-low", page: 2 });
  assert.equal(catalogPageLink(filters, 3), "/catalogo?q=Azul+%26+lino&categoria=cartucheras&disponibles=1&orden=price-low&pagina=3");
  assert.deepEqual(catalogFilters({ q: ["a", "b"], categoria: "no/valido", orden: "invalid", pagina: "-9" }),
    { query: "", category: "", available: false, order: "recent", page: 1 });
});
