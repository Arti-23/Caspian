import { redirect } from "next/navigation";
import { catalogFilters, catalogPageLink } from "../../../shared/catalog/public-filters";
import { catalogProductPath } from "../../../shared/catalog/seo";

export default async function FormerPreview({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const slug = typeof params.producto === "string" ? params.producto : "";
  const product = catalogProductPath(slug);
  if (product) {
    const option = typeof params.opcion === "string" ? new URLSearchParams({ opcion: params.opcion }) : undefined;
    redirect(product + (option ? "?" + option.toString() : ""));
  }
  const filters = catalogFilters(params);
  redirect(params.vista === "catalogo" ? catalogPageLink(filters, filters.page) : "/");
}
