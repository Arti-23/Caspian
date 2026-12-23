"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import type { StorefrontTheme } from "../../../../shared/theme/presets";
import { ThemeScope } from "../../../../shared/theme/theme-scope";
import { BrandLogo } from "../../../../shared/ui/brand-logo";
import { Button } from "../../../../shared/ui/button";
import { ImageUpload } from "../image-upload";
import { publishSettings } from "./actions";

export function BrandingForm({ children, theme, currentLogo }: {
  children: ReactNode; theme: StorefrontTheme; currentLogo: string | null;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [logoChange, setLogoChange] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string>();
  const logo = logoChange ?? currentLogo;

  function showPreview() {
    if (!form.current?.reportValidity()) return;
    const name = new FormData(form.current).get("name");
    if (typeof name === "string" && name.trim()) setPreview(name.trim());
  }

  return (
    <div className="grid gap-4">
      <form ref={form} action={publishSettings} className="grid max-w-lg gap-4">
        {children}
        <fieldset className="grid gap-2">
          <legend className="font-semibold">Logo</legend>
          {logoChange !== undefined && <input type="hidden" name="logo" value={logoChange} />}
          {logo && <Image src={"/gestion/media/" + logo} width={112} height={112} unoptimized
            alt="Logo seleccionado" className="h-auto w-28 rounded-card" />}
          <ImageUpload label="Subir imagen del logo" onUploaded={setLogoChange} onPending={setUploading} />
          {logo && <Button className="w-fit" variant="secondary" disabled={uploading}
            onClick={() => setLogoChange("")}>Usar logo predeterminado</Button>}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={uploading} onClick={showPreview}>Vista previa</Button>
          <Button type="submit" disabled={uploading}>Publicar ajustes</Button>
        </div>
      </form>
      {preview && <ThemeScope theme={theme}>
        <section aria-label="Vista previa de la tienda" className="grid max-w-lg gap-3 rounded-card border border-border bg-background p-4 text-foreground">
          {logo ? <Image src={"/gestion/media/" + logo} width={96} height={96} unoptimized alt="" /> : <BrandLogo logo={theme.logo} alt="" />}
          <h2 className="theme-heading text-2xl">{preview}</h2>
        </section>
      </ThemeScope>}
    </div>
  );
}
