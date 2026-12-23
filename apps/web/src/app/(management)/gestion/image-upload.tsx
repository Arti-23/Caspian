"use client";

import { useState, type ChangeEvent } from "react";
import { imageTypes, uploadManagementMedia } from "../../../shared/media/upload";
import { Input } from "../../../shared/ui/input";

export function ImageUpload({ label = "Subir una imagen nueva", onUploaded, onPending }: {
  label?: string;
  onUploaded: (id: string, name: string) => void;
  onPending: (pending: boolean) => void;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !file.size) return;
    if (!imageTypes.some((type) => type === file.type)) {
      setMessage("Elegí una imagen JPG, PNG o WebP.");
      return;
    }
    setPending(true);
    onPending(true);
    setMessage("Subiendo imagen…");
    try {
      const asset = await uploadManagementMedia(file);
      onUploaded(asset.id, file.name);
      setMessage("Imagen cargada. Guardá los cambios para asociarla.");
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof TypeError) ? error.message : "No pudimos cargar la imagen.");
    } finally {
      setPending(false);
      onPending(false);
    }
  }

  return (
    <div className="grid gap-1">
      <label className="grid gap-1">{label}
        <Input type="file" accept={imageTypes.join(",")} onChange={upload} disabled={pending} />
      </label>
      <p className="text-sm">JPG, PNG o WebP, hasta 4 MB.</p>
      <p role="status" className="text-sm">{message}</p>
    </div>
  );
}
