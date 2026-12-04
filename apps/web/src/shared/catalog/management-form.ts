export const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/iu;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parseCategoryForm(form: FormData) {
  const id = field(form, "id");
  const name = field(form, "name");
  const slug = field(form, "slug");
  if ((id && !uuidPattern.test(id)) || !name || name.length > 160 || slug.length > 120 || !slugPattern.test(slug)) {
    return;
  }
  return { id: id || null, name, slug, published: form.get("published") === "on" };
}

function priceCents(text: string) {
  if (!/^\d{1,8}(?:[.,]\d{1,2})?$/u.test(text)) return;
  const [units, cents = ""] = text.split(/[.,]/u);
  const amount = Number(units) * 100 + Number(cents.padEnd(2, "0"));
  if (amount <= 2_147_483_647) return amount;
}

function attributes(text: string) {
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
  const item = parseCategoryForm(form);
  const mode = field(form, "mode");
  const countText = field(form, "variantCount");
  const revisionText = field(form, "revision");
  const description = field(form, "description");
  if (!item || description.length > 8_000 || (mode !== "simple" && mode !== "variants") ||
    !/^\d{1,2}$/u.test(countText) || (item.id && !/^\d{1,10}$/u.test(revisionText))) return;
  const revision = item.id ? Number(revisionText) : null;
  if (revision !== null && revision > 2_147_483_647) return;
  const count = Number(countText);
  if ((mode === "simple" && count !== 1) || (item.published && count < 1)) return;
  const categoryIds = form.getAll("category");
  if (categoryIds.some((value) => typeof value !== "string" || !uuidPattern.test(value))) return;
  const variants = [];
  const ids = new Set<string>();
  for (let index = 0; index < count; index++) {
    const prefix = "variant-" + index + "-";
    const id = field(form, prefix + "id");
    const name = mode === "simple" ? "Estándar" : field(form, prefix + "name");
    const price = priceCents(field(form, prefix + "price"));
    const options = mode === "simple" ? {} : attributes(field(form, prefix + "attributes"));
    if ((id && (!item.id || !uuidPattern.test(id) || ids.has(id))) ||
      !name || name.length > 160 || price === undefined || !options) return;
    if (id) ids.add(id);
    variants.push({
      id: id || null, name, attributes: options, price_cents: price,
      available: form.get(prefix + "available") === "on",
    });
  }
  return {
    target: item.id, expected_revision: revision, product_slug: item.slug,
    product_name: item.name, product_description: description, should_publish: item.published,
    simple: mode === "simple", category_ids: [...new Set(categoryIds)], variants,
  };
}
