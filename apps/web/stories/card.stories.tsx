import preview from "../.storybook/preview";
import { Card } from "../src/shared/ui/card";
import { StatusBadge } from "../src/shared/ui/status-badge";
import { VariantGallery } from "./variant-gallery";

const meta = preview.meta({ title: "Componentes/Tarjeta", component: Card });

const summary = {
  className: "max-w-sm space-y-3",
  children: (
    <>
      <h2 className="theme-heading text-2xl">Neceser de tela</h2>
      <p className="text-muted-foreground">Cierre de metal y forro interior.</p>
      <StatusBadge tone="success">Disponible</StatusBadge>
    </>
  ),
};

export const Default = meta.story({
  name: "default",
  render: () => <VariantGallery items={[
    { label: "Base", content: <Card>Accesorios textiles.</Card> },
    { label: "Con resumen", content: <Card {...summary} /> },
  ]} />,
});

export const Base = meta.story({ args: { children: "Accesorios textiles." } });
export const Resumen = meta.story({ args: summary });
