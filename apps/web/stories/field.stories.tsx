import preview from "../.storybook/preview";
import { Field } from "../src/shared/ui/field";
import { VariantGallery } from "./variant-gallery";

const label = "Nombre del producto";
const variants = {
  "Vacío": { label },
  "Con ayuda": { label, defaultValue: "Neceser de tela", description: "Este nombre aparece en el catálogo." },
  "Con error": { label, required: true, error: "Ingresá un nombre para el producto." },
  Deshabilitado: { label, defaultValue: "Neceser de tela", disabled: true },
};

const meta = preview.meta({
  title: "Componentes/Campo",
  component: Field,
  args: { label },
  decorators: [(Story) => <div className="max-w-2xl"><Story /></div>],
});

export const Default = meta.story({
  name: "default",
  render: () => <VariantGallery items={Object.entries(variants).map(([name, props]) => ({
    label: name, content: <Field {...props} />,
  }))} />,
});

export const Vacio = meta.story({ name: "Vacío", args: variants["Vacío"] });
export const ConAyuda = meta.story({ args: variants["Con ayuda"] });
export const ConError = meta.story({ args: variants["Con error"] });
export const Deshabilitado = meta.story({ args: variants.Deshabilitado });
