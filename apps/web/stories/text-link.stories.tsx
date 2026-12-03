import preview from "../.storybook/preview";
import { TextLink } from "../src/shared/ui/text-link";
import { VariantGallery } from "./variant-gallery";

const link = { href: "#medidas", children: "Consultar medidas" };
const meta = preview.meta({ title: "Componentes/Enlace", component: TextLink, args: link });

function Measurements() {
  return (
    <section id="medidas" aria-label="Medidas">
      <p>22 cm de ancho por 14 cm de alto.</p>
    </section>
  );
}

export const Default = meta.story({
  name: "default",
  render: (args) => (
    <div className="space-y-4">
      <VariantGallery items={[
        { label: "Independiente", content: <TextLink {...args} /> },
        { label: "En texto", content: <p>Podés <TextLink {...args} /> antes de elegir.</p> },
      ]} />
      <Measurements />
    </div>
  ),
});

export const Independiente = meta.story({
  render: (args) => <div className="space-y-4"><TextLink {...args} /><Measurements /></div>,
});

export const EnTexto = meta.story({
  render: (args) => (
    <div className="space-y-4">
      <p>Antes de elegir el neceser, podés <TextLink {...args} />.</p>
      <Measurements />
    </div>
  ),
});
