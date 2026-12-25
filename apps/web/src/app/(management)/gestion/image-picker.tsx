"use client";

import { useState } from "react";
import { ImageUpload } from "./image-upload";

export type ImageOption = { id: string; alt_text: string };

export function ImagePicker({ name, images, initialId, required, onPending, onSelectionChange }: {
  name: string;
  images: ImageOption[];
  initialId?: string | null;
  required?: boolean;
  onPending: (pending: boolean) => void;
  onSelectionChange?: (id: string) => void;
}) {
  const [selected, setSelected] = useState(initialId ?? "");
  const [uploaded, setUploaded] = useState<ImageOption[]>([]);
  const options = new Map(images.map((image) => [image.id, image.alt_text]));
  if (initialId && !options.has(initialId)) options.set(initialId, "Imagen actual");
  for (const image of uploaded) options.set(image.id, image.alt_text);

  function select(id: string) {
    setSelected(id);
    onSelectionChange?.(id);
  }

  return (
    <div className="grid gap-2">
      <label className="grid gap-1">Imagen
        <select className="ui-field min-h-11 px-3 py-2" name={name} required={required} value={selected}
          onChange={(event) => select(event.target.value)}>
          <option value="">Elegí una imagen</option>
          {[...options].map(([id, label], index) => <option key={id} value={id}>{label || "Imagen " + (index + 1)}</option>)}
        </select>
      </label>
      <ImageUpload onPending={onPending} onUploaded={(id, label) => {
        setUploaded((items) => [...items, { id, alt_text: label }]);
        select(id);
      }} />
    </div>
  );
}
