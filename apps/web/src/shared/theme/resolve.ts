import { hasAccessibleContrast } from "./contrast.ts";
import { caspianTheme, editableColors, fonts, logos, type Palette, type StorefrontTheme } from "./presets.ts";

export type StorefrontConfig = Partial<Pick<StorefrontTheme, "name" | "logo" | "displayFont" | "bodyFont">> & {
  version: 1;
  colors?: Partial<Pick<Palette, (typeof editableColors)[number]>>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isKey<T extends object>(record: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(record, key);
}

export function resolveStorefrontTheme(config?: unknown): StorefrontTheme {
  if (!isRecord(config) || config.version !== 1) return caspianTheme;
  const { name, logo, displayFont, bodyFont, colors } = config;
  const palette = { ...caspianTheme.palette };

  if (name !== undefined && (typeof name !== "string" || !name.trim() || name.trim().length > 80)) return caspianTheme;
  if (logo !== undefined && logo !== null && !isKey(logos, logo)) return caspianTheme;
  if (displayFont !== undefined && !isKey(fonts, displayFont)) return caspianTheme;
  if (bodyFont !== undefined && !isKey(fonts, bodyFont)) return caspianTheme;
  if (colors !== undefined) {
    if (!isRecord(colors)) return caspianTheme;
    for (const [key, value] of Object.entries(colors)) {
      const role = editableColors.find((color) => color === key);
      if (!role || typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) return caspianTheme;
      palette[role] = value;
    }
  }
  if (!hasAccessibleContrast(palette)) return caspianTheme;

  return {
    ...caspianTheme,
    name: name?.trim() ?? caspianTheme.name,
    logo: logo === undefined ? caspianTheme.logo : logo,
    displayFont: displayFont ?? caspianTheme.displayFont,
    bodyFont: bodyFont ?? caspianTheme.bodyFont,
    displayWeight: (displayFont ?? caspianTheme.displayFont) === "lora" ? 400 : 600,
    palette,
  };
}
