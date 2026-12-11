const orders = ["recent", "price-low", "price-high", "name"] as const;
type Order = (typeof orders)[number];
type RawFilters = Record<string, string | string[] | undefined>;

export function catalogFilters(params: RawFilters) {
  const order = orders.find((value) => value === params.orden) ?? "recent";
  const category = typeof params.categoria === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(params.categoria)
    ? params.categoria.slice(0, 120) : "";
  const page = typeof params.pagina === "string" && /^\d{1,5}$/u.test(params.pagina)
    ? Math.min(10_000, Math.max(1, Number(params.pagina))) : 1;
  return {
    order, category, page,
    query: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    available: params.disponibles === "1",
  };
}

export function catalogPageLink(filters: { order: Order; category: string; query: string; available: boolean }, page: number) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.category) params.set("categoria", filters.category);
  if (filters.available) params.set("disponibles", "1");
  if (filters.order !== "recent") params.set("orden", filters.order);
  if (page > 1) params.set("pagina", String(page));
  const query = params.toString();
  return "/catalogo" + (query ? "?" + query : "");
}
