"use client";

import { useState } from "react";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { ImageUpload } from "../image-upload";
import { saveBanner } from "./actions";

type ImageOption = { id: string; alt_text: string };
type Banner = { id: string; heading: string; media_id: string; position: number; published: boolean };

export function BannerForm({ images, banner }: { images: ImageOption[]; banner?: Banner }) {
  const [media, setMedia] = useState(banner?.media_id ?? "");
  const [uploaded, setUploaded] = useState<ImageOption[]>([]);
  const [uploading, setUploading] = useState(false);
  const options = [...images, ...uploaded.filter((option) => !images.some((image) => image.id === option.id))];

  return (
    <form action={saveBanner} className="grid max-w-lg gap-3">
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <label className="grid gap-1">Título<Input name="heading" required maxLength={160} defaultValue={banner?.heading} /></label>
      <label className="grid gap-1">Imagen
        <select className="ui-field min-h-11 px-3 py-2" name="media" required value={media}
          onChange={(event) => setMedia(event.target.value)}>
          <option value="">Elegí una imagen</option>
          {options.map((image, index) => <option key={image.id} value={image.id}>{image.alt_text || "Imagen " + (index + 1)}</option>)}
        </select>
      </label>
      <ImageUpload onPending={setUploading} onUploaded={(id, name) => {
        setUploaded((current) => [...current, { id, alt_text: name }]);
        setMedia(id);
      }} />
      <label className="grid gap-1">Posición<Input name="position" type="number" min={0} max={999999} defaultValue={banner?.position ?? 0} /></label>
      <label className="flex min-h-11 items-center gap-2"><input name="published" type="checkbox" defaultChecked={banner?.published} />Publicado</label>
      <Button type="submit" disabled={uploading}>{banner ? "Guardar banner" : "Crear banner"}</Button>
    </form>
  );
}
