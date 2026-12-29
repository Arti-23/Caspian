import type { AttributeDisplay } from "./attribute-display";
import type { VariantRow } from "./product-combinations";
import { priceCents } from "./management-form.ts";

type PriceAttribute = Pick<AttributeDisplay, "key" | "label" | "kind" | "affectsPrice">;
type PricedVariant = { attributes: Record<string, string>; price_cents: number };

export function affectsPrice(group: PriceAttribute) {
  return group.affectsPrice ?? (group.kind === "dimensions" || group.kind === "size" ||
    (group.kind === "text" && /^(tama[ñn]os?|talles?|medidas?|dimensiones|size)$/iu.test(group.key.trim())));
}

// Only the chosen attributes determine the price. Photos, names and technical details stay per variant.
function priceBuckets<T extends { attributes: Record<string, string> }>(axes: PriceAttribute[], variants: T[]) {
  const buckets = new Map<string, { values: string[]; members: T[] }>();
  for (const variant of variants) {
    const values = axes.map(({ key }) => variant.attributes[key.trim().toLowerCase()]);
    const id = JSON.stringify(values);
    const bucket = buckets.get(id) ?? { values, members: [] };
    bucket.members.push(variant);
    buckets.set(id, bucket);
  }
  return [...buckets.values()];
}

export function pricesAgree(groups: PriceAttribute[], variants: PricedVariant[]) {
  if (!groups.some(({ affectsPrice }) => affectsPrice === false)) return true;
  const axes = groups.filter(({ affectsPrice }) => affectsPrice !== false);
  return priceBuckets(axes, variants).every(({ members }) =>
    members.every(({ price_cents }) => price_cents === members[0].price_cents));
}

// Keep legacy prices independent if grouping by size would combine different amounts.
export function withPriceRules(groups: AttributeDisplay[], rows: VariantRow[]) {
  const defaults = groups.map((group) => ({ ...group, affectsPrice: affectsPrice(group) }));
  if (!sharedPricing(defaults, rows)?.fields.some(({ conflicts }) => conflicts.length)) return defaults;
  return groups.map((group) => ({ ...group, affectsPrice: group.affectsPrice ?? true }));
}

export function sharedPricing(groups: AttributeDisplay[], rows: VariantRow[]) {
  const axes = groups.filter(affectsPrice);
  if (axes.length === groups.length) return;
  const fields = priceBuckets(axes, rows).map(({ values, members }) => {
    const amounts = new Map<number | string, string>();
    for (const { price } of members) {
      const text = price.trim();
      if (text) amounts.set(priceCents(text) ?? text, price);
    }
    return {
      values,
      keys: members.map(({ key }) => key),
      label: values.join(" · ") || "Precio único",
      value: amounts.size === 1 ? [...amounts.values()][0] : "",
      conflicts: amounts.size > 1 ? [...amounts.values()] : [],
    };
  });
  // The database may return variants in a different order than the configured options.
  const positions = axes.map(({ options }) => new Map(options.map(({ value }, i) => [value.trim(), i])));
  fields.sort((a, b) => {
    for (const [i, order] of positions.entries()) {
      const diff = (order.get(a.values[i]) ?? 0) - (order.get(b.values[i]) ?? 0);
      if (diff) return diff;
    }
    return 0;
  });
  return { axes: axes.map(({ label, key }) => label || key.trim()), fields };
}

export type SharedPricing = NonNullable<ReturnType<typeof sharedPricing>>;

export function setSharedPrice(rows: VariantRow[], keys: number[], price: string) {
  return rows.map((row) => keys.includes(row.key) ? { ...row, price } : row);
}

// New colors inherit their size's price. Keep conflicting input intact until the editor chooses an amount.
export function inheritSharedPrices(groups: AttributeDisplay[], rows: VariantRow[]) {
  const pricing = sharedPricing(groups, rows);
  if (!pricing) return rows;
  const prices = new Map<number, string>();
  for (const field of pricing.fields) {
    if (!field.conflicts.length) for (const key of field.keys) prices.set(key, field.value);
  }
  return rows.map((row) => {
    const price = prices.get(row.key);
    return price === undefined || price === row.price ? row : { ...row, price };
  });
}
