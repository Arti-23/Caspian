"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { heroFields, type HeroCopy } from "../../../../shared/catalog/hero-copy";
import type { StorefrontTheme } from "../../../../shared/theme/presets";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { TextLink } from "../../../../shared/ui/text-link";
import { heroPhotoSlots, StorefrontHero } from "../../../(storefront)/_components/storefront-hero";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementFeedback, ManagementFields } from "../../_components/management-page";
import { ManagementDeleteDialog } from "../../_components/management-delete-dialog";
import { StorefrontPreview } from "../../_components/storefront-preview";
import { ImagePicker, type ImageOption } from "../image-picker";
import { saveHeroCopy, saveBanners, type Banner } from "./actions";

const imagePath = (id: string) => id ? `/gestion/media/${id}` : undefined;
const bannerTitle = (banner: Banner) => banner.heading.trim() || "Nuevo banner";
const byVisibility = (items: Banner[]) => [...items.filter(({ published }) => published), ...items.filter(({ published }) => !published)];

export function BannerSettings({ initialCopy, initial, images, theme }: { initialCopy: HeroCopy; initial: Banner[]; images: ImageOption[]; theme: StorefrontTheme }) {
  const caspian = theme.logo === "caspian";
  const [copy, setCopy] = useState(initialCopy);
  const [copyResult, saveCopy, savingCopy] = useActionState(saveHeroCopy, { saved: initialCopy });
  const copyChanged = heroFields.some(({ key }) => copy[key].trim() !== copyResult.saved[key]);
  const [result, save, pending] = useActionState(saveBanners, { snapshot: initial });
  const [banners, setBanners] = useState(initial);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [dragged, setDragged] = useState<string>();
  const [target, setTarget] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  const visible = banners.filter(({ published }) => published);
  const drafts = banners.filter(({ id, published }) => !published && !removedIds.includes(id));
  const pendingRemoval = result.snapshot.flatMap(({ id }) => removedIds.includes(id) ? [id] : []);
  const hero = visible[0];
  const photos = visible.slice(0, heroPhotoSlots.length).map(({ media_id }) =>
    media_id ? { src: `/gestion/media/${media_id}`, alt: "" } : undefined);
  const full = visible.length >= heroPhotoSlots.length;
  const locked = pending || uploading;
  const desired = [...visible, ...drafts].map((banner) => ({
    ...banner, heading: banner.heading.trim(), description: banner.description?.trim() || null,
  }));
  const changed = JSON.stringify(desired) !== JSON.stringify(byVisibility(result.snapshot));
  const incomplete = desired.some(({ heading, media_id }) => !heading || !media_id);

  function edit(id: string, values: Partial<Banner>) {
    setBanners((current) => current.map((item) => item.id === id ? { ...item, ...values } : item));
  }

  function toggle(banner: Banner) {
    setBanners((current) => [...current.filter(({ id }) => id !== banner.id), { ...banner, published: !banner.published }]);
    setAnnouncement(banner.published ? `«${bannerTitle(banner)}» pasó a borradores.` : `«${bannerTitle(banner)}» se agregó al hero.`);
  }

  function move(id: string, nextIndex: number) {
    const index = visible.findIndex((banner) => banner.id === id);
    if (locked || index < 0 || nextIndex < 0 || nextIndex >= visible.length || nextIndex === index) return;
    const next = [...visible];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    setBanners([...next, ...banners.filter(({ published }) => !published)]);
    setAnnouncement(`«${bannerTitle(item)}» quedó en el lugar ${nextIndex + 1}.`);
  }

  function add() {
    const id = crypto.randomUUID();
    setBanners((current) => [...current, { id, heading: "", description: null, media_id: "", published: false }]);
    setEditing(id);
  }

  function renderBanner(banner: Banner, index: number) {
    const name = bannerTitle(banner);
    const src = imagePath(banner.media_id);
    const saved = result.snapshot.find(({ id }) => id === banner.id);
    return <li key={banner.id} className={`rounded-control border ${target === banner.id ? "border-primary bg-selection" : "border-border"}`}
      onDragOver={(event) => {
        if (locked || !banner.published || !dragged || dragged === banner.id) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setTarget(banner.id);
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setTarget((current) => current === banner.id ? undefined : current);
        }
      }}
      onDrop={(event) => {
        if (!dragged || !banner.published) return;
        event.preventDefault();
        move(dragged, index);
        setDragged(undefined);
        setTarget(undefined);
      }}>
      <div className="flex flex-wrap items-center gap-2 p-2">
        {banner.published && visible.length > 1 && <span aria-hidden="true" title="Arrastrar para ordenar" draggable={!locked}
          className="hidden cursor-grab select-none text-muted-foreground [@media(pointer:fine)]:inline-flex"
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", banner.id);
            setDragged(banner.id);
          }}
          onDragEnd={() => { setDragged(undefined); setTarget(undefined); }}>
          <ManagementIcon name="grip" className="pointer-events-none" />
        </span>}
        <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-control bg-muted">
          {src && <Image src={src} alt="" fill sizes="56px" unoptimized draggable={false} className="object-cover" />}
        </span>
        <div className="min-w-24 flex-1 text-sm [overflow-wrap:anywhere]">
          <p className="font-semibold">{name}</p>
          {banner.published && <p className="text-muted-foreground">{heroPhotoSlots[index] ?? "Fuera del collage"}</p>}
        </div>
        <div className="ms-auto flex flex-wrap gap-1">
          <Button variant="secondary" className="size-11 p-0!" title="Editar banner"
            aria-label={`Editar ${name}`} aria-expanded={editing === banner.id} disabled={locked}
            onClick={() => setEditing(editing === banner.id ? undefined : banner.id)}><ManagementIcon name="edit" /></Button>
          {banner.published && (["up", "down"] as const).map((direction) => {
            const next = index + (direction === "up" ? -1 : 1);
            const label = direction === "up" ? "Subir" : "Bajar";
            return <Button key={direction} variant="secondary" className="size-11 p-0! aria-disabled:opacity-50"
              aria-label={`${label} ${name}`} title={label} aria-disabled={locked || next < 0 || next >= visible.length}
              onClick={() => move(banner.id, next)}><ManagementIcon name={direction} /></Button>;
          })}
          <Button variant="secondary" className={banner.published ? "size-11 p-0!" : "gap-2"} disabled={locked || (!banner.published && (full || !src || !banner.heading.trim()))}
            title={banner.published ? "Pasar a borrador" : full ? "Pasá una foto a borrador para liberar un lugar" : "Mostrar en el hero"}
            aria-label={`${banner.published ? "Pasar a borrador" : "Mostrar en el hero"} ${name}`}
            onClick={() => toggle(banner)}>
            <ManagementIcon name={banner.published ? "draft" : "plus"} />{!banner.published && "Mostrar en el hero"}
          </Button>
          {!banner.published && saved?.published === false && <ManagementDeleteDialog disabled={locked}
            label={`Eliminar borrador ${name}`} title="Eliminar foto del hero" confirmLabel="Eliminar borrador"
            description={`«${name}» se eliminará al guardar el hero. La imagen seguirá disponible para reutilizarla.`}
            onConfirm={() => {
              setRemovedIds((current) => [...current, banner.id]);
              if (editing === banner.id) setEditing(undefined);
              setAnnouncement(`«${name}» se marcó para eliminar al guardar.`);
            }} />}
        </div>
      </div>
      {editing === banner.id && <div className="grid gap-3 border-t border-border p-3">
        {(caspian || banner.id !== hero?.id) && <label className="grid gap-1">Nombre de la foto
          <Input maxLength={160} value={banner.heading} disabled={pending} onChange={(event) => edit(banner.id, { heading: event.target.value })} />
        </label>}
        <fieldset disabled={pending}>
          <ImagePicker name="cover" images={images} initialId={banner.media_id} onPending={setUploading}
            onSelectionChange={(media_id) => edit(banner.id, { media_id })} />
        </fieldset>
        {!saved && <ManagementDeleteDialog className="w-fit" disabled={locked}
          label="Descartar banner nuevo" title="Descartar banner nuevo" triggerText="Descartar banner nuevo" confirmLabel="Descartar"
          description="Se perderán los cambios de este banner nuevo." onConfirm={() => {
            setBanners((current) => current.filter(({ id }) => id !== banner.id));
            setEditing(undefined);
          }} />}
      </div>}
    </li>;
  }

  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
    <div className="grid min-w-0 gap-5">
    {caspian && <form action={saveCopy} className="grid gap-3 border-b border-border pb-5">
      <h3 className="font-semibold">Textos del hero</h3>
      <ManagementFields>
        {[...heroFields.filter(({ key }) => key !== "description" && key !== "note"),
          ...heroFields.filter(({ key }) => key === "description" || key === "note")].map(({ key, label, limit }) => {
          const required = key === "title" || key === "button";
          const field = {
            name: key, maxLength: limit, required, disabled: savingCopy, value: copy[key],
            onChange: ({ target: { value } }: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              setCopy(current => ({ ...current, [key]: value })),
          };
          return <label key={key} className={`grid gap-1.5 text-sm font-medium ${key === "description" || key === "note" ? "col-span-full" : ""}`}>
            <span className="flex items-center justify-between gap-2">
              {label}
              <span className="text-xs font-normal text-muted-foreground">{copy[key].length}/{limit}</span>
            </span>
            {key === "description" || key === "note"
              ? <textarea {...field} rows={key === "note" ? 2 : 3} className="ui-field px-3 py-2" />
              : <Input {...field} />}
          </label>;
        })}
      </ManagementFields>
      <p className="text-sm text-muted-foreground">Solo el título y el botón son obligatorios. Dejá los demás campos vacíos para ocultarlos.</p>
      <Button type="submit" className="w-fit gap-2" disabled={!copyChanged || savingCopy || !copy.title.trim() || !copy.button.trim()}>
        <ManagementIcon name="save" /> {savingCopy ? "Guardando…" : "Guardar textos"}
      </Button>
      <ManagementFeedback error={copyResult.error && copyResult.message}
        success={!copyResult.error && !copyChanged && copyResult.message} />
    </form>}
    <form action={save} className="grid min-w-0 gap-4">
      <input type="hidden" name="banners" value={JSON.stringify(desired)} />
      <input type="hidden" name="removed" value={JSON.stringify(pendingRemoval)} />
      {!caspian && hero && <div className="grid gap-3 border-b border-border pb-4">
        <label className="grid gap-1.5 text-sm font-medium">Título del hero
          <Input maxLength={160} value={hero.heading} disabled={pending}
            onChange={(event) => edit(hero.id, { heading: event.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Descripción del hero (opcional)
          <textarea rows={3} maxLength={500} className="ui-field px-3 py-2" value={hero.description ?? ""} disabled={pending}
            onChange={(event) => edit(hero.id, { description: event.target.value })} />
        </label>
      </div>}
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Fotos del hero</h3>
          <TextLink href="#vista-previa-banners" className="text-sm lg:hidden">Ver vista previa</TextLink>
        </div>
        {visible.length ? <ol className="grid gap-2">{visible.map(renderBanner)}</ol> :
          <p className="text-sm text-muted-foreground">Inicio usa el hero predeterminado.</p>}
      </section>
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Borradores</h3>
          <Button variant="secondary" className="gap-2" disabled={locked} onClick={add}>
            <ManagementIcon name="plus" /> Agregar foto
          </Button>
        </div>
        {drafts.length ? <ul className="grid gap-2">{drafts.map(renderBanner)}</ul> :
          <p className="text-sm text-muted-foreground">Todavía no hay borradores.</p>}
      </section>
      {full && drafts.length > 0 && <p className="text-sm text-muted-foreground">El collage tiene cuatro lugares. Pasá una foto a borrador para liberar un lugar.</p>}
      {incomplete && <p className="text-sm text-muted-foreground">Completá el nombre y la imagen de cada foto para guardar.</p>}
      {pendingRemoval.length > 0 && <div className="flex flex-wrap items-center gap-2 text-sm">
        <p>{pendingRemoval.length === 1 ? "Se eliminará 1 borrador al guardar." : `Se eliminarán ${pendingRemoval.length} borradores al guardar.`}</p>
        <Button variant="secondary" disabled={locked}
          onClick={() => setRemovedIds((current) => current.filter((id) => !pendingRemoval.includes(id)))}>Deshacer</Button>
      </div>}
      <Button type="submit" disabled={!changed || incomplete || locked} className="w-fit gap-2">
        <ManagementIcon name="save" /> {pending ? "Guardando…" : caspian ? "Guardar fotos" : "Guardar hero"}
      </Button>
      <p role="status" className="sr-only">{announcement}</p>
      <ManagementFeedback error={result.error && result.message} success={!result.error && !changed && result.message} />
    </form>
    </div>
    <div className="grid min-w-0 gap-3 lg:sticky lg:top-20">
      <StorefrontPreview theme={theme} id="vista-previa-banners" title="Vista previa · Hero de Inicio">
        <StorefrontHero copy={copy} heading={hero ? bannerTitle(hero) : theme.name} description={hero?.description}
          photos={photos} caspian={theme.logo === "caspian"}
          previewId="banner-settings-hero" />
      </StorefrontPreview>
    </div>
  </div>;
}
