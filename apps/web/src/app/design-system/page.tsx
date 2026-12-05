import { notFound } from "next/navigation";
import { managementTheme, type StorefrontTheme, type Theme } from "../../shared/theme/presets";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { Alert } from "../../shared/ui/alert";
import { BrandLogo } from "../../shared/ui/brand-logo";
import { Button } from "../../shared/ui/button";
import { Card } from "../../shared/ui/card";
import { Dialog } from "../../shared/ui/dialog";
import { Field } from "../../shared/ui/field";
import { StatusBadge } from "../../shared/ui/status-badge";
import { TextLink } from "../../shared/ui/text-link";
import { storefrontTheme } from "../../store-config";
import { privateMetadata } from "../../shared/catalog/seo";

export const metadata = privateMetadata;

function ThemeSample({ id, label, theme, brand }: {
  id: string;
  label: string;
  theme: Theme;
  brand?: StorefrontTheme;
}) {
  return (
    <ThemeScope theme={theme}>
      <section aria-labelledby={id} className="p-4 sm:p-6">
        <h2 id={id} className="theme-heading text-3xl">{label}</h2>
        <Card className="mt-4 max-w-2xl space-y-4">
          {brand && <BrandLogo logo={brand.logo} alt="" />}
          <div className="flex flex-wrap gap-3">
            <Button>Guardar</Button>
            <Dialog title="Diálogo de ejemplo" triggerLabel="Abrir diálogo">
              <p>Probá cerrar con Escape y volver a recorrer los controles con Tab.</p>
            </Dialog>
            <Button variant="destructive">Eliminar borrador</Button>
          </div>
          <Field label="Nombre" defaultValue="Neceser de tela" />
          <Field label="Categoría" error="Ingresá una categoría." />
          <div className="flex flex-wrap gap-2">
            <StatusBadge>✓ Borrador seleccionado</StatusBadge>
            <StatusBadge tone="success">Publicado</StatusBadge>
          </div>
          <Alert>Indicá las medidas en centímetros.</Alert>
          <TextLink href="#muestrario">Volver al inicio del muestrario</TextLink>
        </Card>
      </section>
    </ThemeScope>
  );
}

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="mx-auto max-w-3xl">
      <h1 id="muestrario" className="p-4 text-2xl font-semibold sm:p-6">Muestrario de temas</h1>
      <ThemeSample id="caspian" label={storefrontTheme.name} theme={storefrontTheme} brand={storefrontTheme} />
      <ThemeSample id="management" label="Store Management" theme={managementTheme} />
    </main>
  );
}
