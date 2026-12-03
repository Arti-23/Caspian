import preview from "../.storybook/preview";
import { StatusBadge } from "../src/shared/ui/status-badge";
import { VariantGallery } from "./variant-gallery";

const variants = {
  Borrador: { children: "Borrador", tone: "neutral" },
  Publicado: { children: "Publicado", tone: "success" },
  Pendiente: { children: "Revisión pendiente", tone: "warning" },
  Error: { children: "Error de publicación", tone: "danger" },
  Informativo: { children: "Edición disponible", tone: "info" },
} as const;

const meta = preview.meta({ title: "Componentes/Estado", component: StatusBadge });

export const Default = meta.story({
  name: "default",
  render: () => <VariantGallery items={Object.entries(variants).map(([label, props]) => ({
    label, content: <StatusBadge {...props} />,
  }))} />,
});

export const Borrador = meta.story({ args: variants.Borrador });
export const Publicado = meta.story({ args: variants.Publicado });
export const Pendiente = meta.story({ args: variants.Pendiente });
export const Error = meta.story({ args: variants.Error });
export const Informativo = meta.story({ args: variants.Informativo });
