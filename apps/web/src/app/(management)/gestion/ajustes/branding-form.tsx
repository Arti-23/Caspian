"use client";

import { useActionState, useState } from "react";
import type { StorefrontTheme } from "../../../../shared/theme/presets";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { StorefrontBrand } from "../../../(storefront)/_components/storefront-brand";
import storefront from "../../../(storefront)/_components/storefront.module.css";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementFeedback, ManagementFields } from "../../_components/management-page";
import { StorefrontPreview } from "../../_components/storefront-preview";
import { ImageUpload } from "../image-upload";
import { publishSettings } from "./actions";

export function BrandingForm({ theme, currentLogo, currentPhone }: {
  theme: StorefrontTheme; currentLogo: string | null; currentPhone: string;
}) {
  const [result, save, pending] = useActionState(publishSettings, {});
  const [name, setName] = useState(theme.name);
  const [phone, setPhone] = useState(currentPhone);
  const [logoChange, setLogoChange] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const logo = logoChange ?? currentLogo;
  const preview = { ...theme, name: name.trim() || "Nombre de la tienda" };

  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
    <form action={save} className="grid min-w-0 gap-4">
      <ManagementFields>
        <label className="grid gap-1">Nombre de la tienda
          <Input name="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="grid gap-1">WhatsApp con código de país
          <Input name="whatsapp" inputMode="tel" pattern="[1-9][0-9]{7,14}" value={phone}
            placeholder="5491123456789" onChange={(event) => setPhone(event.target.value)} />
          <span className="text-sm text-muted-foreground">Es el número que recibe los pedidos desde el carrito.</span>
        </label>
      </ManagementFields>
      <fieldset className="grid gap-2">
        <legend className="mb-1 font-semibold">Logo</legend>
        {logoChange !== undefined && <input type="hidden" name="logo" value={logoChange} />}
        <ImageUpload label="Subir logo" dropzone onUploaded={setLogoChange} onPending={setUploading} />
        {logo && <Button className="w-fit" variant="secondary" disabled={pending || uploading}
          onClick={() => setLogoChange("")}>Usar logo predeterminado</Button>}
      </fieldset>
      <Button type="submit" disabled={pending || uploading} className="w-fit gap-2">
        <ManagementIcon name="save" /> {pending ? "Guardando…" : "Guardar datos de la tienda"}
      </Button>
      <ManagementFeedback error={result.error && result.message} success={!result.error && result.message} />
    </form>
    <div className="grid min-w-0 gap-3">
      <StorefrontPreview theme={preview} title="Vista previa · Encabezado">
        <div className={storefront.brand}>
          <StorefrontBrand theme={preview} logoSrc={logo ? `/gestion/media/${logo}` : undefined} />
        </div>
      </StorefrontPreview>
      <dl className="grid gap-2 rounded-control border border-border p-3 text-sm">
        <div><dt className="font-semibold">Nombre en la pestaña</dt><dd className="[overflow-wrap:anywhere]">{preview.name}</dd></div>
        <div><dt className="font-semibold">Destino de los pedidos</dt>
          <dd className="[overflow-wrap:anywhere]">{phone.trim() ? `+${phone.trim()}` : "WhatsApp sin configurar"}</dd>
        </div>
      </dl>
    </div>
  </div>;
}
