import preview from "../.storybook/preview";
import { Button } from "../src/shared/ui/button";
import { VariantGallery } from "./variant-gallery";

const variants = {
  Principal: { children: "Guardar borrador", variant: "primary" },
  Secundario: { children: "Volver", variant: "secondary" },
  Destructivo: { children: "Eliminar borrador", variant: "destructive" },
  Deshabilitado: { children: "Guardar borrador", disabled: true },
} as const;

const meta = preview.meta({
  title: "Componentes/Botón",
  component: Button,
  args: variants.Principal,
  argTypes: { variant: { control: "select", options: ["primary", "secondary", "destructive"] } },
});

export const Default = meta.story({
  name: "default",
  render: () => <VariantGallery items={Object.entries(variants).map(([label, props]) => ({
    label, content: <Button {...props} />,
  }))} />,
});

export const Principal = meta.story({ args: variants.Principal });
export const Secundario = meta.story({ args: variants.Secundario });
export const Destructivo = meta.story({ args: variants.Destructivo });
export const Deshabilitado = meta.story({ args: variants.Deshabilitado });
