"use client";

import { useState } from "react";
import { Button } from "../../../../../shared/ui/button";
import { Input } from "../../../../../shared/ui/input";
import { ImagePicker, type ImageOption } from "../../image-picker";
import { saveHomePlacement } from "./actions";

export type Placement = { id: string; name: string; published: boolean; home_position: number | null };
export type CategoryPlacement = Placement & { home_media_id: string | null };

export function PlacementForm({ item, categoryImages }: { item: Placement | CategoryPlacement; categoryImages?: ImageOption[] }) {
  const [uploading, setUploading] = useState(false);
  return (
    <form action={saveHomePlacement} className="grid max-w-lg gap-3 pb-3">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="kind" value={categoryImages ? "category" : "product"} />
      <label className="grid gap-1">Posición en portada
        <Input name="position" type="number" min={0} max={999999} step={1}
          defaultValue={item.home_position ?? ""} placeholder="Sin mostrar" />
      </label>
      {categoryImages && "home_media_id" in item && <ImagePicker name="media" images={categoryImages}
        initialId={item.home_media_id} onPending={setUploading} />}
      <Button type="submit" disabled={uploading} className="w-fit">Guardar posición</Button>
    </form>
  );
}
