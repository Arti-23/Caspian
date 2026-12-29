export const representations = [
  ["text", "Texto"], ["color", "Color"], ["pattern", "Estampado o imagen"], ["size", "Talle"],
  ["dimensions", "Medidas"], ["material", "Material"], ["finish", "Terminación"],
] as const;

type Representation = typeof representations[number][0];

export type AttributeOption = { value: string; description?: string; swatch?: string; imageId?: string };
export type AttributeDisplay = { key: string; label?: string; kind: Representation; affectsPrice?: boolean; options: AttributeOption[] };

export function attributeGroups(variants: readonly { attributes: Record<string, unknown> }[], configured?: readonly AttributeDisplay[] | null) {
  const values = new Map<string, Set<string>>();
  for (const variant of variants) {
    for (const [key, value] of Object.entries(variant.attributes)) {
      if (typeof value !== "string" && typeof value !== "number") continue;
      const text = String(value).trim();
      if (!text) continue;
      const options = values.get(key) ?? new Set<string>();
      options.add(text);
      values.set(key, options);
    }
  }
  const byKey = new Map((configured ?? []).map((group) => [group.key, group]));
  const keys = new Set([...byKey.keys(), ...values.keys()]);
  return [...keys].flatMap((key): AttributeDisplay[] => {
    const available = values.get(key);
    if (!available) return [];
    const group = byKey.get(key);
    const options = group?.options.filter(({ value }) => available.delete(value)) ?? [];
    return [{
      key, label: group?.label, kind: group?.kind ?? (/^colou?r$/i.test(key) ? "color" : "text"),
      affectsPrice: group?.affectsPrice,
      options: [...options, ...[...available].map((value) => ({ value }))],
    }];
  });
}

export function parseAttributeDisplay(raw: string, imageIds: readonly string[]): AttributeDisplay[] | null {
  if (!raw) return [];
  if (raw.length > 160_000) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(data) || data.length > 50) return null;
  const keys = new Set<string>();
  const photos = new Set(imageIds);
  const clean: AttributeDisplay[] = [];
  for (const group of data) {
    if (!group || typeof group.key !== "string" || !group.key.trim() || group.key.length > 60 || keys.has(group.key) ||
      !representations.some(([key]) => key === group.kind) || !Array.isArray(group.options) || group.options.length > 99 ||
      (group.affectsPrice !== undefined && typeof group.affectsPrice !== "boolean") ||
      (group.label !== undefined && (typeof group.label !== "string" || group.label.length > 60))) return null;
    keys.add(group.key);
    const options: AttributeOption[] = [];
    const seen = new Set<string>();
    for (const option of group.options) {
      if (!option || typeof option.value !== "string" || !option.value.trim() || option.value.length > 160 || seen.has(option.value) ||
        (option.description !== undefined && (typeof option.description !== "string" || option.description.length > 160)) ||
        (option.swatch && (typeof option.swatch !== "string" || !/^#[0-9a-f]{6}$/i.test(option.swatch))) ||
        (option.imageId && (typeof option.imageId !== "string" || !photos.has(option.imageId)))) return null;
      seen.add(option.value);
      options.push({ value: option.value, description: option.description?.trim() || undefined,
        swatch: option.swatch || undefined, imageId: option.imageId || undefined });
    }
    clean.push({ key: group.key, kind: group.kind, affectsPrice: group.affectsPrice, label: group.label?.trim() || undefined, options });
  }
  return clean;
}
