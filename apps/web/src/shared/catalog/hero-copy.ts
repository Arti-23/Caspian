export const heroFields = [
  { key: "eyebrow", label: "Texto superior", limit: 45 },
  { key: "title", label: "Título principal", limit: 160 },
  { key: "stitched", label: "Texto bordado", limit: 16 },
  { key: "description", label: "Descripción", limit: 500 },
  { key: "button", label: "Texto del botón del catálogo", limit: 28 },
  { key: "note", label: "Nota manuscrita (escritorio)", limit: 48 },
] as const;

export type HeroCopy = Record<typeof heroFields[number]["key"], string>;

export const defaultHeroCopy: HeroCopy = {
  eyebrow: "Detalles que acompañan",
  title: "Hecho",
  stitched: "a mano",
  description: "Pequeñas cosas para todos los días. Diseñadas y confeccionadas con amor.",
  button: "Ver catálogo",
  note: "pequeños detalles\nhechos con amor ♡",
};

export function parseHeroCopy(value: unknown): HeroCopy | null {
  if (!value || typeof value !== "object") return null;
  const copy = { ...defaultHeroCopy };
  for (const { key, limit } of heroFields) {
    const text = (value as Record<string, unknown>)[key];
    if (typeof text !== "string") return null;
    copy[key] = text.replace(/\r\n?/g, "\n").trim();
    if (copy[key].length > limit) return null;
  }
  return copy.title && copy.button ? copy : null;
}

export function legacyHeroCopy(banner?: { heading: string; description: string | null }): HeroCopy {
  const title = banner?.heading.trim();
  const standard = !title || title === "Colección de muestra" || title === "Hecho a mano";
  return {
    ...defaultHeroCopy,
    title: standard ? defaultHeroCopy.title : title,
    stitched: standard ? defaultHeroCopy.stitched : "",
    description: banner?.description || defaultHeroCopy.description,
  };
}
