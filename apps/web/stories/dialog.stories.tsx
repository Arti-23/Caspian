import { useState } from "react";
import preview from "../.storybook/preview";
import { Button } from "../src/shared/ui/button";
import { Dialog, DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../src/shared/ui/dialog";
import { Field } from "../src/shared/ui/field";
import { VariantGallery } from "./variant-gallery";

const meta = preview.meta({ title: "Componentes/Diálogo", component: Dialog });

const details = {
  title: "Detalles del producto",
  triggerLabel: "Ver detalles",
  children: "Neceser con cierre y forro interior. Medidas: 22 × 14 cm.",
};

function EditDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Neceser de tela");

  return (
    <DialogRoot open={open} onOpenChange={setOpen}>
      <DialogTrigger>Editar nombre</DialogTrigger>
      <DialogContent title="Editar producto" description="El nombre se actualiza al guardar.">
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("name");
          if (typeof value !== "string" || !value.trim()) return;
          setName(value.trim());
          setOpen(false);
        }}>
          <Field name="name" label="Nombre del producto" defaultValue={name} required />
          <div className="flex flex-wrap gap-2">
            <DialogClose variant="secondary">Cancelar</DialogClose>
            <Button type="submit">Guardar</Button>
          </div>
        </form>
      </DialogContent>
      <p className="mt-2 text-sm" role="status">{name}</p>
    </DialogRoot>
  );
}

function ScrollDialog() {
  return (
    <DialogRoot>
      <DialogTrigger>Ver cuidados</DialogTrigger>
      <DialogContent
        title="Cuidados del producto"
        description="Indicaciones para conservar la tela y el cierre."
        initialFocus="title"
        dismissOnOutside
      >
        <div className="space-y-6">
          <dl className="space-y-5">
            {[
              ["Lavado", "Lavá a mano en agua fría y con jabón neutro. Evitá dejar el neceser en remojo."],
              ["Secado", "Secá a la sombra en un lugar ventilado. Dejá el cierre abierto para que se airee el forro."],
              ["Planchado", "Si necesitás quitar arrugas, usá temperatura baja y colocá un paño entre la plancha y la tela."],
              ["Guardado", "Guardá el neceser seco. Evitá apoyar objetos pesados sobre el cierre."],
            ].map(([term, definition]) => (
              <div key={term} className="space-y-1">
                <dt className="font-semibold">{term}</dt>
                <dd>{definition}</dd>
              </div>
            ))}
          </dl>
          <DialogClose>Cerrar</DialogClose>
        </div>
      </DialogContent>
    </DialogRoot>
  );
}

export const Default = meta.story({
  name: "default",
  args: details,
  render: (args) => <VariantGallery items={[
    { label: "Básico", content: <Dialog {...args} /> },
    { label: "Formulario controlado", content: <EditDialog /> },
    { label: "Contenido largo", content: <ScrollDialog /> },
  ]} />,
});

export const Detalles = meta.story({ args: details });
export const FormularioControlado = meta.story({ args: details, render: () => <EditDialog /> });
export const ContenidoLargo = meta.story({ args: details, render: () => <ScrollDialog /> });
