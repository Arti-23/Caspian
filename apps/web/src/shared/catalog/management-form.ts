export const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/iu;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function suggestProductSlug(name: string) {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "").slice(0, 120).replace(/-$/u, "");
}

function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parseCatalogRevision(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^\d{1,10}$/u.test(value)) return;
  const revision = Number(value);
  if (revision <= 2_147_483_647) return revision;
}

export function parseCategoryForm(form: FormData) {
  const id = field(form, "id");
  const name = field(form, "name");
  const slug = field(form, "slug");
  const revision = parseCatalogRevision(form.get("revision"));
  if ((id && (!uuidPattern.test(id) || revision === undefined)) ||
    !name || name.length > 160 || slug.length > 120 || !slugPattern.test(slug)) {
    return;
  }
  return { id: id || null, revision, name, slug, published: form.get("published") === "on" };
}

export function priceCents(text: string) {
  if (!/^\d{1,8}(?:[.,]\d{1,2})?$/u.test(text)) return;
  const [units, cents = ""] = text.split(/[.,]/u);
  const amount = Number(units) * 100 + Number(cents.padEnd(2, "0"));
  if (amount <= 2_147_483_647) return amount;
}

export function parseVariantAttributes(text: string) {
  const entries = new Map<string, string>();
  if (!text) return {};
  for (const line of text.split(/\r?\n/u)) {
    if (!line.trim()) continue;
    const colon = line.indexOf(":");
    if (colon === -1) return;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (!key || !value || key.length > 60 || value.length > 160 || entries.has(key)) return;
    entries.set(key, value);
  }
  return Object.fromEntries(entries);
}

export function parseProductForm(form: FormData) {
  const id = field(form, "id");
  const name = field(form, "name");
  const revision = parseCatalogRevision(form.get("revision"));
  if ((id && (!uuidPattern.test(id) || revision === undefined)) || !name || name.length > 160) return;
  const published = form.get("published") === "on";
  const mode = field(form, "mode");
  const countText = field(form, "variantCount");
  const description = field(form, "description");
  if (description.length > 8_000 || (mode !== "simple" && mode !== "variants") ||
    !/^\d{1,2}$/u.test(countText)) return;
  const count = Number(countText);
  if ((mode === "simple" && count !== 1) || (published && count < 1)) return;
  const categoryIds = form.getAll("category");
  if (categoryIds.some((value) => typeof value !== "string" || !uuidPattern.test(value))) return;
  const variants = [];
  const ids = new Set<string>();
  for (let index = 0; index < count; index++) {
    const prefix = "variant-" + index + "-";
    const variantId = field(form, prefix + "id");
    const name = mode === "simple" ? "Estándar" : field(form, prefix + "name");
    const price = priceCents(field(form, prefix + "price"));
    const options = mode === "simple" ? {} : parseVariantAttributes(field(form, prefix + "attributes"));
    if ((variantId && (!id || !uuidPattern.test(variantId) || ids.has(variantId))) ||
      !name || name.length > 160 || price === undefined || !options) return;
    if (variantId) ids.add(variantId);
    const photoId = field(form, prefix + "photo");
    if (photoId && !uuidPattern.test(photoId)) return;
    variants.push({
      id: variantId || null, name, attributes: options, price_cents: price,
      available: true,
      commercial_enabled: mode === "simple" || field(form, prefix + "offer") !== "disabled",
      photo_id: photoId || null,
    });
  }
  if (published && !variants.some((variant) => variant.commercial_enabled)) return;
  return {
    target: id || null, expected_revision: revision ?? null,
    product_name: name, product_description: description, should_publish: published,
    simple: mode === "simple", category_ids: [...new Set(categoryIds)], variants,
  };
}
