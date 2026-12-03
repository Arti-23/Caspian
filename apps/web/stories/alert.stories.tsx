import preview from "../.storybook/preview";
import { Alert } from "../src/shared/ui/alert";
import { VariantGallery } from "./variant-gallery";

const variants = {
  Contexto: { children: "Indicá las medidas en centímetros.", tone: "context" },
  "Confirmación": { children: "El producto se publicó.", tone: "success" },
  Advertencia: { children: "Revisá el precio antes de publicar.", tone: "warning" },
  Error: { children: "No se pudo guardar el borrador.", tone: "danger" },
  Informativo: { children: "Podés guardar y continuar más tarde.", tone: "info" },
} as const;

const meta = preview.meta({ title: "Componentes/Aviso", component: Alert, args: { className: "max-w-lg" } });

export const Default = meta.story({
  name: "default",
  render: () => <VariantGallery items={Object.entries(variants).map(([label, props]) => ({
    label, content: <Alert {...props} />,
  }))} />,
});

export const Contexto = meta.story({ args: variants.Contexto });
export const Confirmacion = meta.story({ name: "Confirmación", args: variants["Confirmación"] });
export const Advertencia = meta.story({ args: variants.Advertencia });
export const Error = meta.story({ args: variants.Error });
export const Informativo = meta.story({ args: variants.Informativo });
