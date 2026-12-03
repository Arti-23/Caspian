import { feedback, type Palette } from "./presets.ts";

function luminance(hex: string) {
  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrast(a: string, b: string) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function hasAccessibleContrast(colors: Palette) {
  const surfaces = [colors.background, colors.card, colors.muted, colors.selection, colors["accent-subtle"]];
  const primaryStates = [colors.primary, colors["primary-hover"], colors["primary-active"]];
  const destructive = feedback["danger-foreground"];

  return surfaces.every((surface) =>
    contrast(colors.foreground, surface) >= 4.5
      && contrast(colors["muted-foreground"], surface) >= 4.5
      && contrast(colors.primary, surface) >= 4.5
      && contrast(colors.input, surface) >= 3
      && contrast(destructive, surface) >= 3
      && primaryStates.every((action) => contrast(action, surface) >= 3),
  )
    && primaryStates.every((action) => contrast(action, colors["primary-foreground"]) >= 4.5)
    && contrast(colors.foreground, colors.input) >= 3
    && contrast(destructive, colors.card) >= 4.5
    && contrast(colors["accent-subtle-foreground"], colors["accent-subtle"]) >= 4.5;
}
