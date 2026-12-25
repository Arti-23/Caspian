export const fonts = {
  lora: '"Lora Variable", Georgia, serif',
  "dm-sans": '"DM Sans Variable", system-ui, sans-serif',
  "system-sans": "system-ui, sans-serif",
  "system-serif": "Georgia, serif",
};

export const logos = {
  caspian: { src: "/brand/caspian-logo.png", width: 2172, height: 724 },
};

export const managementLogo = { src: "/brand/caspian-gestion-logo.png", width: 2172, height: 724 };

export const editableColors = [
  "background", "selection", "primary", "primary-hover", "primary-active",
] as const;

type EditableColor = (typeof editableColors)[number];

export type Palette = Record<EditableColor
  | "foreground" | "card" | "muted" | "muted-foreground" | "primary-foreground"
  | "border" | "input" | "accent-decorative" | "accent-subtle"
  | "accent-subtle-foreground", string>;

export type Theme = {
  palette: Palette;
  displayFont: keyof typeof fonts;
  bodyFont: keyof typeof fonts;
  displayWeight: 400 | 600;
  geometry: Record<"control-radius" | "card-radius" | "overlay-radius"
    | "raised-shadow" | "overlay-shadow", string>;
};

export type StorefrontTheme = Theme & { name: string; logo: keyof typeof logos | null };

export const feedback = {
  success: "#E8F4EA",
  "success-foreground": "#215C43",
  warning: "#FFF1D6",
  "warning-foreground": "#754814",
  danger: "#FBEAEC",
  "danger-foreground": "#9B3138",
  info: "#E9F2FA",
  "info-foreground": "#275476",
};

export const caspianTheme: StorefrontTheme = {
  name: "Caspian",
  logo: "caspian",
  displayFont: "lora",
  bodyFont: "dm-sans",
  displayWeight: 400,
  palette: {
    background: "#FCF8F4", foreground: "#352924", card: "#FFFFFF",
    muted: "#F1E5D9", "muted-foreground": "#66534C", selection: "#F9E5E3",
    primary: "#884850", "primary-hover": "#713C43", "primary-active": "#60323A",
    "primary-foreground": "#FFFFFF", border: "#DDCBC1", input: "#987D70",
    "accent-decorative": "#CB797A", "accent-subtle": "#F9E5E3",
    "accent-subtle-foreground": "#884850",
  },
  geometry: {
    "control-radius": "0.75rem", "card-radius": "1rem", "overlay-radius": "1.25rem",
    "raised-shadow": "0 2px 6px rgb(53 41 36 / 8%)",
    "overlay-shadow": "0 12px 32px rgb(53 41 36 / 16%)",
  },
};

export const managementTheme: Theme = {
  displayFont: "dm-sans",
  bodyFont: "dm-sans",
  displayWeight: 600,
  palette: {
    background: "#F8F7F4", foreground: "#17212D", card: "#FFFFFF",
    muted: "#F1ECE5", "muted-foreground": "#475569", selection: "#EBE2D5",
    primary: "#244C62", "primary-hover": "#193B50", "primary-active": "#142F40",
    "primary-foreground": "#FFFFFF", border: "#D7CFC4", input: "#786C61",
    "accent-decorative": "#B8795E", "accent-subtle": "#F2E1D7",
    "accent-subtle-foreground": "#754531",
  },
  geometry: {
    "control-radius": "0.5rem", "card-radius": "0.75rem", "overlay-radius": "1rem",
    "raised-shadow": "0 1px 3px rgb(23 33 45 / 10%)",
    "overlay-shadow": "0 8px 24px rgb(23 33 45 / 18%)",
  },
};
