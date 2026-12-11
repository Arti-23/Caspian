"use client";

import { useState } from "react";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { ImagePicker, type ImageOption } from "../image-picker";
import { saveBanner } from "./actions";

type Banner = { id: string; heading: string; description: string | null; media_id: string; position: number; published: boolean };

export function BannerForm({ images, banner }: { images: ImageOption[]; banner?: Banner }) {
  const [uploading, setUploading] = useState(false);

  return (
    <form action={saveBanner} className="grid max-w-lg gap-3">
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <label className="grid gap-1">Título<Input name="heading" required maxLength={160} defaultValue={banner?.heading} /></label>
      <label className="grid gap-1">Descripción de portada (opcional)
        <textarea name="description" rows={3} maxLength={500} defaultValue={banner?.description ?? ""}
          className="ui-field px-3 py-2" />
      </label>
      <ImagePicker name="media" images={images} initialId={banner?.media_id} required onPending={setUploading} />
      <label className="grid gap-1">Posición<Input name="position" type="number" min={0} max={999999} defaultValue={banner?.position ?? 0} /></label>
      <label className="flex min-h-11 items-center gap-2"><input name="published" type="checkbox" defaultChecked={banner?.published} />Publicado</label>
      <Button type="submit" disabled={uploading}>{banner ? "Guardar banner" : "Crear banner"}</Button>
    </form>
  );
}
