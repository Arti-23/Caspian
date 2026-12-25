"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductThumbnail({ id }: { id?: string }) {
  const [failedId, setFailedId] = useState<string>();
  return <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-control bg-muted">
    {id && id !== failedId
      ? <Image src={`/gestion/media/${id}`} alt="" unoptimized width={64} height={64}
        className="size-full object-cover" onError={() => setFailedId(id)} />
      : <span className="text-xs text-muted-foreground">Sin foto</span>}
  </span>;
}
