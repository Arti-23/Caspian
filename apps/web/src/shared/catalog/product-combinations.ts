import type { AttributeDisplay, AttributeOption } from "./attribute-display";
import { inheritSharedPrices } from "./product-pricing.ts";

export function optionSignature(attributes: Record<string, string>) {
  return JSON.stringify(Object.entries(attributes).sort(([left], [right]) => left.localeCompare(right)));
}

export function generateProductCombinations(text: string): Record<string, string>[] | null {
  const groups: { key: string; options: { value: string }[] }[] = [];

  for (const line of text.split(/\r?\n/u)) {
    if (!line.trim()) continue;
    const colon = line.indexOf(":");
    if (colon < 0) return null;
    groups.push({ key: line.slice(0, colon), options: line.slice(colon + 1).split(",").map((value) => ({ value })) });
  }
  return buildProductCombinations(groups);
}

type Group = { key: string; options: readonly { value: string }[] };
type Attributes = Record<string, string>;
export type CombinationError = { group: number; option?: number; message: string };
type Result = { error?: undefined; combinations: Attributes[] } | { error: CombinationError; combinations?: undefined };

function evaluateGroups(groups: readonly Group[]): Result {
  const labels = new Set<string>();
  let combinations: Attributes[] = [{}];

  for (const [group, { key, options }] of groups.entries()) {
    const label = key.trim().toLowerCase();
    if (!label) return { error: { group, message: "Escribí el nombre del atributo." } };
    if (label.length > 60 || /[:\r\n]/u.test(label)) {
      return { error: { group, message: "Usá hasta 60 caracteres y evitá los dos puntos en el nombre." } };
    }
    if (labels.has(label)) return { error: { group, message: "Ya hay otro atributo con ese nombre." } };
    labels.add(label);
    if (!options.length) return { error: { group, message: "Agregá al menos una opción." } };
    const values = new Set<string>();
    for (const [option, entry] of options.entries()) {
      const value = entry.value.trim();
      if (!value || value.length > 160 || /[\r\n]/u.test(value)) {
        return { error: { group, option, message: "Completá la opción o quitala de la lista." } };
      }
      if (values.has(value)) return { error: { group, option, message: `La opción «${value}» está repetida.` } };
      values.add(value);
    }
    const count = combinations.length * values.size;
    if (count > 99) return { error: { group, message: `Se formarían ${count} variantes. El máximo es 99.` } };
    combinations = combinations.flatMap((item) => [...values].map((value) => ({ ...item, [label]: value })));
  }
  return { combinations: groups.length ? combinations : [] };
}

export function buildProductCombinations(groups: readonly Group[]) {
  return groups.length ? evaluateGroups(groups).combinations ?? null : null;
}

export type OptionDraft = AttributeOption & { uid: string; sourceValue?: string };
export type AttributeDraft = Omit<AttributeDisplay, "options"> & {
  uid: string;
  sourceKey?: string;
  options: OptionDraft[];
};

export function draftAttributeGroups(groups: readonly AttributeDisplay[]): AttributeDraft[] {
  return groups.map((group, index) => ({ ...group, uid: String(index), sourceKey: group.key,
    options: group.options.map((option, position) => ({ ...option, uid: index + "-" + position, sourceValue: option.value })) }));
}

// Enter opens another input. Only an untouched empty input is disposable.
function isOption(entry: OptionDraft) {
  return Boolean(entry.value.trim() || entry.sourceValue || entry.description?.trim() || entry.swatch || entry.imageId);
}

export function inspectAttributeDrafts(groups: readonly AttributeDraft[]): Result {
  const filled = groups.map(({ key, options }) => ({ key, options: options.filter(isOption) }));
  const result = evaluateGroups(filled);
  const error = result.error;
  if (!error || error.option === undefined) return result;
  const option = groups[error.group].options.indexOf(filled[error.group].options[error.option]);
  return { error: { ...error, option } };
}

export type VariantRow = {
  key: number;
  id?: string;
  name: string;
  attributes: Attributes;
  specifics?: string;
  price: string;
  enabled: boolean;
  photo: string;
};

export function blankVariant(key: number): VariantRow {
  return { key, name: "", attributes: {}, price: "", enabled: true, photo: "" };
}

function combinationName(attributes: Attributes) {
  return Object.values(attributes).join(" · ").slice(0, 160);
}

// Match by the previous values, so editing a label or moving an option preserves the row's identity.
export function reconcileVariants(groups: AttributeDraft[], combinations: Attributes[], rows: VariantRow[], simple: boolean) {
  const previousKeys = groups.flatMap(({ sourceKey }) => sourceKey ? [sourceKey] : []);
  const previous = new Map<string, VariantRow>();
  for (const row of rows) {
    const kept = Object.entries(row.attributes).filter(([key]) => previousKeys.includes(key));
    const signature = optionSignature(Object.fromEntries(kept));
    if (!previous.has(signature)) previous.set(signature, row);
  }
  const uniformPrice = rows.every((row) => row.price === rows[0].price) ? rows[0]?.price ?? "" : "";
  let nextKey = rows.reduce((max, row) => Math.max(max, row.key + 1), 0);
  const retained = new Set<number>();
  const next: VariantRow[] = [];
  for (const attributes of combinations) {
    const oldValues = new Map<string, string>();
    for (const group of groups) {
      if (!group.sourceKey) continue;
      const option = group.options.find((item) => item.value.trim() === attributes[group.key.trim().toLowerCase()]);
      if (option?.sourceValue !== undefined) oldValues.set(group.sourceKey, option.sourceValue);
    }
    const known = oldValues.size === previousKeys.length;
    const original = known ? previous.get(optionSignature(Object.fromEntries(oldValues))) : undefined;
    // An existing product can intentionally omit combinations.
    if (known && !original && previousKeys.length && rows.length) continue;
    const match = original && !retained.has(original.key) ? original : undefined;
    if (match) retained.add(match.key);
    const customName = match && !simple && match.name !== combinationName(match.attributes);
    next.push({
      ...(match ?? { ...blankVariant(nextKey++), price: original?.price ?? uniformPrice }),
      name: customName ? match.name : combinationName(attributes),
      attributes,
    });
  }

  const synced = groups.map((group) => ({
    ...group, sourceKey: group.key.trim().toLowerCase(),
    options: group.options.map((entry) => ({ ...entry, sourceValue: entry.value.trim() || undefined })),
  }));
  return { rows: inheritSharedPrices(synced, next), groups: synced, removed: rows.filter((row) => !retained.has(row.key)) };
}
