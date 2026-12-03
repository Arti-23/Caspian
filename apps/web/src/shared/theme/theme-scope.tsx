import type { CSSProperties, ReactNode } from "react";
import { feedback, fonts, type Theme } from "./presets.ts";
import { ThemePortal } from "./theme-portal";

export function ThemeScope({ children, theme }: { children: ReactNode; theme: Theme }) {
  const tokens = {
    ...feedback,
    ...theme.palette,
    ...theme.geometry,
    "body-font": fonts[theme.bodyFont],
    "display-font": fonts[theme.displayFont],
    "display-weight": theme.displayWeight,
  };
  const style = Object.fromEntries(Object.entries(tokens).map(([key, value]) => [`--${key}`, value])) as CSSProperties;

  return (
    <div data-theme="" className="bg-background font-body text-foreground" style={style}>
      <ThemePortal>{children}</ThemePortal>
    </div>
  );
}
