import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Fundamentos/Tema" });

const swatches = [
  { label: "Fondo", className: "bg-background text-foreground" },
  { label: "Superficie", className: "bg-card text-card-foreground" },
  { label: "Selección", className: "bg-accent text-accent-foreground" },
  { label: "Acción", className: "bg-primary text-primary-foreground" },
  { label: "Destacado", className: "bg-accent-subtle text-accent-subtle-foreground" },
];

function TypeSample() {
  return (
    <div className="space-y-4">
      <h1 className="theme-heading text-4xl">Caspian</h1>
      <p>Cartucheras, neceseres y bolsos artesanales.</p>
    </div>
  );
}

function ColorSample() {
  return (
    <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {swatches.map(({ label, className }) => (
        <li key={label} className={`rounded-card border border-border p-3 text-sm ${className}`}>{label}</li>
      ))}
    </ul>
  );
}

export const Default = meta.story({
  name: "default",
  render: () => (
    <section aria-label="Muestras del tema" className="max-w-2xl space-y-4">
      <TypeSample />
      <ColorSample />
    </section>
  ),
});

export const Paleta = meta.story({ render: () => <ColorSample /> });
export const Tipografia = meta.story({ name: "Tipografía", render: () => <TypeSample /> });
