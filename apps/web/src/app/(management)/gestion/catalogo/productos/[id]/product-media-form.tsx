"use client";

import Image from "next/image";
import { useState, type Dispatch, type SetStateAction } from "react";
import { Button } from "../../../../../../shared/ui/button";
import { ManagementIcon } from "../../../../_components/management-icon";
import { ManagementDeleteDialog } from "../../../../_components/management-delete-dialog";
import { ImageUpload } from "../../../image-upload";
import { saveProductMedia } from "../../actions";

export type ProductAsset = { id: string; alt_text: string; kind: "image" | "video" | null };

export function ProductMediaFields({ items, setItems, onPending, allowVideos = false }: {
  items: ProductAsset[]; setItems: Dispatch<SetStateAction<ProductAsset[]>>; onPending: (pending: boolean) => void;
  allowVideos?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [dragged, setDragged] = useState<string>();
  const primary = items.find((asset) => asset.kind === "image")?.id;

  function moveTo(index: number, destination: number) {
    const next = [...items];
    const [asset] = next.splice(index, 1);
    next.splice(destination, 0, asset);
    setItems(next);
  }

  return <fieldset className="grid min-w-0 gap-3">
    <legend className="mb-2 font-semibold">{allowVideos ? "Fotos y videos del producto" : "Imágenes del producto"}</legend>
    <ImageUpload label={allowVideos ? "Subir fotos o videos" : "Subir imágenes"} dropzone allowVideos={allowVideos}
      maxFiles={Math.max(0, 100 - items.length)}
      onPending={(pending) => {
        setUploading(pending);
        onPending(pending);
      }}
      onUploaded={(id, name, kind) => setItems((current) => [...current, { id, alt_text: name, kind }])} />
    {items.length > 0 && <ol className="grid gap-2">
      {items.map((asset, index) => {
        const label = asset.alt_text || (asset.kind === "video" ? "Video " : "Imagen ") + (index + 1);
        return <li key={asset.id} className="flex flex-wrap items-center gap-3 rounded-control border border-border p-2"
          onDragOver={(event) => { if (dragged && dragged !== asset.id && !uploading) event.preventDefault(); }}
          onDrop={(event) => {
            const from = items.findIndex(({ id }) => id === dragged);
            if (from < 0 || uploading) return;
            event.preventDefault();
            moveTo(from, index);
            setDragged(undefined);
          }}>
          <span draggable={!uploading} aria-hidden="true" title="Arrastrar para reordenar"
            className="cursor-grab select-none text-muted-foreground"
            onDragStart={(event) => {
              event.dataTransfer.setData("text/plain", asset.id);
              event.dataTransfer.effectAllowed = "move";
              setDragged(asset.id);
            }} onDragEnd={() => setDragged(undefined)}>⠿</span>
          <input type="hidden" name="media" value={asset.id} />
          {asset.kind === "image" && <Image src={`/gestion/media/${asset.id}`} alt="" width={56} height={56}
            unoptimized className="size-14 shrink-0 rounded-control bg-muted object-cover" />}
          {asset.kind === "video" && <video src={`/gestion/media/${asset.id}`} controls preload="none"
            aria-label={label} className="h-14 w-24 shrink-0 rounded-control bg-muted" />}
          <div className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">
            {label}
            {asset.id === primary && <span className="block text-muted-foreground">Imagen principal</span>}
          </div>
          <div className="flex flex-wrap gap-1">
            {asset.kind === "image" && asset.id !== primary && <Button variant="secondary"
              disabled={uploading} onClick={() => moveTo(index, 0)}>Hacer principal</Button>}
            {items.length > 1 && <>
              <Button type="button" variant="secondary" className="size-11 p-0!" title="Subir en el orden"
                aria-label={`Subir ${label} en el orden`} onClick={() => moveTo(index, index - 1)} disabled={uploading || index === 0}>
                <ManagementIcon name="up" />
              </Button>
              <Button type="button" variant="secondary" className="size-11 p-0!" title="Bajar en el orden"
                aria-label={`Bajar ${label} en el orden`} onClick={() => moveTo(index, index + 1)} disabled={uploading || index === items.length - 1}>
                <ManagementIcon name="down" />
              </Button>
            </>}
            <ManagementDeleteDialog label={`Quitar ${label}`} title="Quitar archivo del producto"
              description={`«${label}» se quitará de la ficha cuando guardes. El archivo seguirá disponible.`}
              confirmLabel="Quitar archivo" disabled={uploading}
              onConfirm={() => setItems((current) => current.filter(({ id }) => id !== asset.id))} />
          </div>
        </li>;
      })}
    </ol>}
  </fieldset>;
}

export function ProductMediaForm({ id, revision, assets }: { id: string; revision: number; assets: ProductAsset[] }) {
  const [uploading, setUploading] = useState(false);
  const [items, setItems] = useState(assets);

  return (
    <form action={saveProductMedia} className="grid max-w-2xl gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="revision" value={revision} />
      <ProductMediaFields items={items} setItems={setItems} onPending={setUploading} allowVideos />
      <Button type="submit" disabled={uploading} className="gap-2"><ManagementIcon name="save" /> Guardar multimedia</Button>
    </form>
  );
}
