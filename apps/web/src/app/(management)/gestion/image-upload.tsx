"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { imageTypes, uploadManagementMedia } from "../../../shared/media/upload";
import { Input } from "../../../shared/ui/input";
import { ManagementIcon } from "../_components/management-icon";

export function ImageUpload({ label = "Subir una imagen nueva", onUploaded, onPending, dropzone = false, maxFiles = 1, allowVideos = false }: {
  label?: string;
  onUploaded: (id: string, name: string, kind: "image" | "video") => void;
  onPending: (pending: boolean) => void;
  dropzone?: boolean;
  maxFiles?: number;
  allowVideos?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const helpId = useId();
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const formats = allowVideos ? [...imageTypes, "video/mp4"] : imageTypes;

  async function upload(files: File[]) {
    if (busy.current || !files.length || maxFiles === 0) return;
    if (files.length > maxFiles) {
      setMessage(maxFiles === 1 ? "Podés agregar un archivo más." : `Podés agregar hasta ${maxFiles} archivos más.`);
      return;
    }
    if (files.some((file) => !file.size || !formats.some((type) => type === file.type))) {
      setMessage(allowVideos ? "Elegí una imagen JPG, PNG o WebP, o un video MP4." : "Elegí una imagen JPG, PNG o WebP.");
      return;
    }
    busy.current = true;
    setPending(true);
    onPending(true);
    setMessage(files.length === 1 ? "Subiendo archivo…" : "Subiendo archivos…");
    try {
      for (const file of files) {
        const asset = await uploadManagementMedia(file);
        onUploaded(asset.id, file.name, asset.kind);
      }
      setMessage(dropzone ? "" : "Imagen cargada. Guardá los cambios para asociarla.");
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof TypeError) ? error.message : "No pudimos cargar la imagen.");
    } finally {
      busy.current = false;
      setPending(false);
      onPending(false);
    }
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    void upload(files);
  }

  return (
    <div className="grid gap-1">
      {dropzone ? <>
        <input ref={input} type="file" accept={formats.join(",")} onChange={pick} multiple={maxFiles > 1} hidden />
        <button type="button" aria-describedby={helpId} disabled={pending || maxFiles === 0}
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            if (pending || !maxFiles) return;
            event.dataTransfer.dropEffect = "copy";
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void upload(Array.from(event.dataTransfer.files));
          }}
          className={`grid min-h-28 place-content-center gap-1 rounded-control border-2 border-dashed px-4 py-5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${dragging ? "border-primary bg-muted" : "border-border enabled:hover:border-primary enabled:hover:bg-muted"}`}>
          <ManagementIcon name="upload" className="pointer-events-none mb-1 justify-self-center text-primary" />
          <span className="pointer-events-none font-semibold">{label}</span>
          <span className="pointer-events-none text-sm text-muted-foreground">
            {allowVideos ? "Arrastrá los archivos acá o hacé clic para buscarlos" :
              maxFiles === 1 ? "Arrastrá una imagen acá o hacé clic para buscarla" : "Arrastrá las imágenes acá o hacé clic para buscarlas"}
          </span>
        </button>
      </> : <label className="grid gap-1">{label}
        <Input type="file" accept={imageTypes.join(",")} onChange={pick} disabled={pending} />
      </label>}
      <p id={helpId} className="text-sm text-muted-foreground">
        {allowVideos ? "JPG, PNG, WebP o MP4 corto, hasta 4 MB por archivo." : "JPG, PNG o WebP, hasta 4 MB por imagen."}
      </p>
      <p role="status" className="text-sm">{message}</p>
    </div>
  );
}
