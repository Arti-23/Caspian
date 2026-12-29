"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { homepageTitleLimit } from "../../../../shared/catalog/homepage-titles";
import type { CatalogItem } from "../../../../shared/catalog/public-catalog";
import type { Theme } from "../../../../shared/theme/presets";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { TextLink } from "../../../../shared/ui/text-link";
import { CategoryAccordion } from "../../../(storefront)/_components/category-accordion";
import { ProductGrid } from "../../../(storefront)/_components/product-tile";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementFeedback } from "../../_components/management-page";
import { ManagementDeleteDialog } from "../../_components/management-delete-dialog";
import { StorefrontPreview } from "../../_components/storefront-preview";
import { ImagePicker, type ImageOption } from "../image-picker";
import { saveHomepageBlock, saveHomepageTitle, type HomepageSave } from "./actions";

export type HomepageItem = { id: string; name: string; photo?: string; product?: CatalogItem };

const mediaPath = (id?: string) => id ? `/gestion/media/${id}` : undefined;

export function HomepageBlock({ items, initial, kind, theme, headingText, titleUnavailable, images = [] }: {
  items: HomepageItem[]; initial: HomepageSave["snapshot"]; kind: "category" | "product"; theme: Theme; images?: ImageOption[];
  headingText: string;
  titleUnavailable: boolean;
}) {
  const [result, save, pending] = useActionState(saveHomepageBlock, { snapshot: initial });
  const [titleResult, saveTitle, titlePending] = useActionState(saveHomepageTitle, {});
  const [sectionTitle, setSectionTitle] = useState(headingText);
  const [order, setOrder] = useState(() => initial.map(({ id }) => id));
  const [covers, setCovers] = useState<Record<string, string>>(() =>
    Object.fromEntries(initial.map(({ id, image_id }) => [id, image_id ?? ""])));
  const [editing, setEditing] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [dragged, setDragged] = useState<string>();
  const [dropTarget, setDropTarget] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  const byId = new Map(items.map((item) => [item.id, item]));
  const shown = order.flatMap((id) => byId.get(id) ?? []);
  const hidden = items.filter(({ id }) => !order.includes(id));
  const categories = kind === "category";
  const desired = order.map((id) => categories ? { id, image_id: covers[id] ?? "" } : { id });
  const changed = JSON.stringify(desired) !== JSON.stringify(result.snapshot);
  const missingCover = categories && order.some((id) => !covers[id]);
  const locked = pending || uploading;
  const previewId = `vista-previa-portada-${kind}`;
  const previewTitle = sectionTitle.trim() || headingText;

  function move(id: string, destination: number) {
    const origin = order.indexOf(id);
    if (locked || origin < 0 || destination < 0 || destination >= order.length || origin === destination) return;
    const next = [...order];
    next.splice(origin, 1);
    next.splice(destination, 0, id);
    setOrder(next);
    setAnnouncement(`${byId.get(id)?.name} quedó en el lugar ${destination + 1}.`);
  }

  function show(item: HomepageItem) {
    if (categories && !covers[item.id]) {
      setEditing(item.id);
      return;
    }
    setOrder((current) => [...current, item.id]);
    setEditing(undefined);
    setAnnouncement(`${item.name} se agregó al final de la portada.`);
  }

  function thumbnail(item: HomepageItem) {
    const src = categories ? mediaPath(covers[item.id]) : item.photo;
    return <span className="relative size-12 shrink-0 overflow-hidden rounded-control bg-muted">
      {src ? <Image src={src} alt="" fill unoptimized draggable={false} sizes="48px" className="object-cover" />
        : <ManagementIcon name={categories ? "category" : "product"} className="absolute inset-0 m-auto text-muted-foreground" />}
    </span>;
  }

  function coverPicker(item: HomepageItem, placed: boolean) {
    if (!categories || editing !== item.id) return null;
    return <div className="grid gap-2 border-t border-border p-3">
      <ImagePicker name="cover" images={images} initialId={covers[item.id]} onPending={setUploading}
        onSelectionChange={(image) => setCovers((current) => ({ ...current, [item.id]: image }))} />
      <div className="flex flex-wrap gap-2">
        {!placed && <Button type="button" disabled={locked || !covers[item.id]} onClick={() => show(item)} className="gap-2">
          <ManagementIcon name="plus" /> Mostrar en portada
        </Button>}
        <Button type="button" variant="secondary" disabled={locked} onClick={() => setEditing(undefined)}>Cerrar selector</Button>
      </div>
    </div>;
  }

  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
    <div className="grid min-w-0 gap-5">
      {titleUnavailable ? <ManagementFeedback error="No pudimos cargar el título de esta sección." /> :
        <form action={saveTitle} className="grid gap-2 border-b border-border pb-4">
          <input type="hidden" name="kind" value={kind} />
          <label className="grid gap-1.5 text-sm font-medium">
            {categories ? "Título de Categorías" : "Título de Destacados"}
            <Input name="title" value={sectionTitle} required maxLength={homepageTitleLimit}
              onChange={(event) => setSectionTitle(event.target.value)} />
          </label>
          <Button type="submit" variant="secondary" disabled={titlePending} className="justify-self-start">
            {titlePending ? "Guardando…" : "Guardar título"}
          </Button>
          <ManagementFeedback error={titleResult.error && titleResult.message} success={!titleResult.error && titleResult.message} />
        </form>}
      <form action={save} className="grid min-w-0 gap-4">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="order" value={JSON.stringify(desired)} />
        <section className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">En portada</h3>
            <TextLink href={`#${previewId}`} className="text-sm lg:hidden">Ver vista previa</TextLink>
          </div>
          {shown.length > 0 ? <>
            <p className="text-sm text-muted-foreground">Arrastrá desde el tirador o usá las flechas para cambiar el orden.</p>
            <ol className="grid gap-2">
              {shown.map((item, index) => <li key={item.id}
                className={`rounded-control border ${dropTarget === item.id ? "border-primary bg-selection" : "border-border"}`}
                onDragOver={(event) => {
                  if (!dragged || locked || dragged === item.id) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDropTarget(item.id);
                }}
                onDragLeave={(event) => {
                  if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                    setDropTarget((current) => current === item.id ? undefined : current);
                  }
                }}
                onDrop={(event) => {
                  if (!dragged) return;
                  event.preventDefault();
                  move(dragged, index);
                  setDragged(undefined);
                  setDropTarget(undefined);
                }}>
                <div className="flex flex-wrap items-center gap-2 p-2">
                  <span aria-hidden="true" title="Arrastrar para ordenar" draggable={!locked && shown.length > 1}
                    className="hidden touch-none select-none text-muted-foreground [@media(pointer:fine)]:grid [@media(pointer:fine)]:place-items-center [&[draggable=true]]:cursor-grab"
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", item.id);
                      setDragged(item.id);
                    }}
                    onDragEnd={() => { setDragged(undefined); setDropTarget(undefined); }}>
                    <ManagementIcon name="grip" className="pointer-events-none" />
                  </span>
                  {thumbnail(item)}
                  <span className="min-w-24 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{item.name}</span>
                  <div className="ms-auto flex flex-wrap gap-1">
                    {categories && <Button type="button" variant="secondary" className="size-11 p-0!" disabled={locked}
                      aria-label={`Cambiar foto de ${item.name}`} title="Cambiar foto"
                      onClick={() => setEditing(editing === item.id ? undefined : item.id)}><ManagementIcon name="edit" /></Button>}
                    {(["up", "down"] as const).map((direction) => {
                      const target = index + (direction === "up" ? -1 : 1);
                      const label = direction === "up" ? "Subir" : "Bajar";
                      return <Button key={direction} type="button" variant="secondary" className="size-11 p-0! aria-disabled:opacity-50"
                        title={label} aria-label={`${label} ${item.name}`} aria-disabled={locked || target < 0 || target >= order.length}
                        onClick={() => move(item.id, target)}><ManagementIcon name={direction} /></Button>;
                    })}
                    <ManagementDeleteDialog label={`Quitar de portada ${item.name}`} title="Quitar de portada"
                      description={`«${item.name}» saldrá de Inicio cuando guardes el bloque. Seguirá publicado en el catálogo.`}
                      confirmLabel="Quitar de portada" disabled={locked} onConfirm={() => {
                        setOrder((current) => current.filter((id) => id !== item.id));
                        if (editing === item.id) setEditing(undefined);
                        setAnnouncement(`${item.name} se quitó de la portada.`);
                      }} />
                  </div>
                </div>
                {coverPicker(item, true)}
              </li>)}
            </ol>
          </> : <p className="text-sm text-muted-foreground">El bloque queda oculto en Inicio si la lista está vacía.</p>}
        </section>
        <section className="grid gap-2">
          <h3 className="font-semibold">Fuera de portada</h3>
          {hidden.length > 0 ? <ul className="grid gap-2">
            {hidden.map((item) => <li key={item.id} className="rounded-control border border-border">
              <div className="flex flex-wrap items-center gap-2 p-2">
                {thumbnail(item)}
                <span className="min-w-24 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{item.name}</span>
                {editing !== item.id && <Button type="button" variant="secondary" disabled={locked} className="ms-auto gap-2"
                  onClick={() => show(item)} aria-label={`Mostrar en portada ${item.name}`}>
                  <ManagementIcon name="plus" /> Mostrar en portada
                </Button>}
              </div>
              {coverPicker(item, false)}
            </li>)}
          </ul> : <p className="text-sm text-muted-foreground">{items.length ? "Ya están todos en portada." : "Publicá elementos para agregarlos a este bloque."}</p>}
        </section>
        {missingCover && <p className="text-sm text-danger-foreground">Elegí una foto para cada categoría en portada.</p>}
        <Button type="submit" disabled={!changed || missingCover || locked} className="w-fit gap-2">
          <ManagementIcon name="save" /> {pending ? "Guardando…" : "Guardar cambios"}
        </Button>
        <p role="status" className="sr-only">{announcement}</p>
        {result.message && (result.error || !changed) &&
          <p role={result.error ? "alert" : "status"} className={`text-sm ${result.error ? "text-danger-foreground" : "text-success-foreground"}`}>{result.message}</p>}
      </form>
    </div>
    <StorefrontPreview theme={theme} id={previewId} scroll title={`Vista previa · ${categories ? "Categorías" : "Destacados"}`}>
      {shown.length === 0 ? <>
        <h2 className="mb-2 text-xl wrap-anywhere">{previewTitle}</h2>
        <p className="text-sm text-muted-foreground">El bloque está vacío.</p>
      </> :
        categories ? <>
          <CategoryAccordion preview headingText={previewTitle} categories={shown.flatMap((item, index) => {
            const src = mediaPath(covers[item.id]);
            return src ? [{ id: item.id, title: item.name, order: index, href: "/catalogo", image: { src, alt: "" } }] : [];
          })} />
          {missingCover && <p className="text-sm text-muted-foreground">Las categorías aparecen acá al elegir su foto.</p>}
        </> : <>
          <h2 className="mb-3 text-xl wrap-anywhere">{previewTitle}</h2>
          <ProductGrid featured preview entries={shown.flatMap(({ product }) => product ?? [])} />
        </>}
    </StorefrontPreview>
  </div>;
}
