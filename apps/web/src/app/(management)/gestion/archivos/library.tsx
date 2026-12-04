"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "../../../../shared/ui/button";
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../../shared/ui/dialog";
import { Input } from "../../../../shared/ui/input";

type Asset = { id: string; kind: "image" | "video"; alt_text: string; deleting: boolean };
type ProductMedia = { id: string; name: string; assets: string[] };

export function MediaLibrary({ assets, productMedia }: { assets: Asset[]; productMedia: ProductMedia[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size) return;
    setPending(true);
    setMessage("");
    try {
      const result = await fetch("/gestion/media", { method: "POST", body: file, headers: { "Content-Type": file.type } });
      if (result.ok) {
        form.reset();
        setMessage("Archivo cargado.");
        router.refresh();
      } else if (result.status === 413) {
        setMessage("El archivo supera los 4 MB.");
      } else if (result.status === 415) {
        setMessage("Revisá el formato o la duración del video.");
      } else {
        setMessage("No pudimos cargar el archivo.");
      }
    } catch {
      setMessage("No pudimos cargar el archivo.");
    } finally {
      setPending(false);
    }
  }

  async function remove(asset: Asset) {
    setPending(true);
    setMessage("");
    try {
      const result = await fetch("/gestion/media/" + asset.id, { method: "DELETE" });
      setMessage(result.ok ? "Archivo eliminado." :
        result.status === 409 ? "El archivo sigue asociado a contenido." : "No pudimos eliminar el archivo.");
      router.refresh();
    } catch {
      setMessage("No pudimos eliminar el archivo.");
    } finally {
      setPending(false);
    }
  }

  async function move(product: ProductMedia, index: number, direction: -1 | 1) {
    const order = [...product.assets];
    const asset = order[index];
    const neighbor = order[index + direction];
    if (!asset || !neighbor) return;
    order[index] = neighbor;
    order[index + direction] = asset;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/gestion/media/orden", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: product.id, assets: order }),
      });
      setMessage(response.ok ? "Orden guardado." : "No pudimos guardar el orden. Volvé a intentarlo.");
      router.refresh();
    } catch {
      setMessage("No pudimos guardar el orden.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form onSubmit={upload} className="grid max-w-md gap-3">
        <label className="grid gap-2">
          Archivo
          <Input name="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" required />
        </label>
        <p className="text-sm">Hasta 4 MB. Los videos MP4 pueden durar hasta 30 segundos.</p>
        <Button type="submit" disabled={pending}>Cargar archivo</Button>
      </form>
      <p role="status" aria-live="polite">{message}</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {assets.map((asset) => (
          <li key={asset.id} className="grid content-start gap-2">
            {asset.deleting ? <p>Borrado pendiente</p> : asset.kind === "video" ? (
              <video controls preload="metadata" src={"/gestion/media/" + asset.id} className="w-full" />
            ) : (
              <div className="relative aspect-video">
                <Image unoptimized fill sizes="(max-width: 640px) 100vw, 480px"
                  className="object-contain" src={"/gestion/media/" + asset.id} alt={asset.alt_text || "Vista previa de archivo"} />
              </div>
            )}
            <DialogRoot>
              <DialogTrigger variant="destructive" disabled={pending}>
                {asset.deleting ? "Reintentar borrado" : "Eliminar archivo"}
              </DialogTrigger>
              <DialogContent title="Eliminar archivo"
                description="Solo se puede borrar si ningún producto, banner o logo usa este archivo.">
                <div className="mt-4 flex flex-wrap gap-2">
                  <DialogClose variant="secondary">Cancelar</DialogClose>
                  <DialogClose variant="destructive" onClick={() => void remove(asset)}>Eliminar</DialogClose>
                </div>
              </DialogContent>
            </DialogRoot>
          </li>
        ))}
      </ul>
      {productMedia.map((product) => (
        <section key={product.id} aria-label={"Orden de archivos de " + product.name} className="grid gap-3">
          <h2 className="text-xl font-semibold">{product.name}</h2>
          <ol className="grid list-decimal gap-3 pl-6">
            {product.assets.map((id, index) => (
              <li key={id}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-auto">{assets.find((asset) => asset.id === id)?.alt_text || "Archivo " + (index + 1)}</span>
                  <Button variant="secondary" disabled={pending || index === 0}
                    onClick={() => void move(product, index, -1)}>Subir</Button>
                  <Button variant="secondary" disabled={pending || index === product.assets.length - 1}
                    onClick={() => void move(product, index, 1)}>Bajar</Button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
