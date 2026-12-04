"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { caspianTheme, editableColors, type StorefrontTheme } from "../../../../shared/theme/presets";
import { resolveStorefrontTheme } from "../../../../shared/theme/resolve";
import { ThemeScope } from "../../../../shared/theme/theme-scope";
import { Button } from "../../../../shared/ui/button";
import { publishSettings } from "./actions";

export function BrandingForm({ children }: { children: ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<{ theme: StorefrontTheme; logo: string } | null>(null);
  const [invalid, setInvalid] = useState(false);

  function showPreview() {
    if (!form.current) return;
    const values = new FormData(form.current);
    const theme = resolveStorefrontTheme({
      version: 1, name: values.get("name")?.toString(), displayFont: values.get("displayFont"), bodyFont: values.get("bodyFont"),
      colors: Object.fromEntries(editableColors.map((key) => [key, values.get(key)])),
    });
    setInvalid(theme === caspianTheme);
    setPreview(theme === caspianTheme ? null : { theme, logo: values.get("logo")?.toString() ?? "" });
  }

  return (
    <div className="grid gap-4">
      <form ref={form} action={publishSettings} className="grid max-w-lg gap-4">
        {children}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={showPreview}>Vista previa</Button>
          <Button type="submit">Publicar ajustes</Button>
        </div>
      </form>
      {invalid && <p role="alert">Revisá el nombre y el contraste de los colores.</p>}
      {preview && <ThemeScope theme={preview.theme}>
        <section aria-label="Vista previa de la tienda" className="grid max-w-lg gap-3 rounded-card border border-border bg-background p-4 text-foreground">
          {preview.logo && <Image src={"/gestion/media/" + preview.logo} width={96} height={96} unoptimized alt="" />}
          <h2 className="theme-heading text-2xl">{preview.theme.name}</h2>
          <p>Vista previa de la tipografía y los colores.</p>
        </section>
      </ThemeScope>}
    </div>
  );
}
