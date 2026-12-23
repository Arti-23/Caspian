"use client";

import { useState } from "react";
import { Button } from "../../../../../../shared/ui/button";
import { TextLink } from "../../../../../../shared/ui/text-link";
import { ImageUpload } from "../../../image-upload";
import { saveProductMedia } from "../../actions";

type Asset = { id: string; alt_text: string; kind: "image" | "video" | null };

export function ProductMediaForm({ id, revision, assets, attached }: {
  id: string; revision: number; assets: Asset[]; attached: string[];
}) {
  const [uploaded, setUploaded] = useState<Asset[]>([]);
  const [uploading, setUploading] = useState(false);
  const selected = new Set([...attached, ...uploaded.map((asset) => asset.id)]);
  const options = new Map([...uploaded, ...assets].map((asset) => [asset.id, asset]));

  return (
    <form action={saveProductMedia} className="grid max-w-lg gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="revision" value={revision} />
      <fieldset className="grid gap-2">
        <legend className="font-semibold">Archivos del producto</legend>
        <ImageUpload onPending={setUploading} onUploaded={(assetId, name) =>
          setUploaded((current) => [...current, { id: assetId, alt_text: name, kind: "image" }])} />
        {[...options.values()].map((asset, index) => (
          <label key={asset.id} className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="media" value={asset.id} defaultChecked={selected.has(asset.id)} />
            {asset.alt_text || (asset.kind === "video" ? "Video " : "Imagen ") + (index + 1)}
          </label>
        ))}
      </fieldset>
      <Button type="submit" disabled={uploading}>Guardar archivos</Button>
      <TextLink href="/gestion/archivos">Ver archivos y ordenar</TextLink>
    </form>
  );
}
