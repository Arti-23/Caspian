"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { parseVariantAttributes, priceCents, suggestProductSlug } from "../../../../../../shared/catalog/management-form";
import type { CatalogItem } from "../../../../../../shared/catalog/public-catalog";
import type { Theme } from "../../../../../../shared/theme/presets";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { TextLink } from "../../../../../../shared/ui/text-link";
import { DialogClose, DialogContent, DialogRoot } from "../../../../../../shared/ui/dialog";
import { ManagementDeleteDialog } from "../../../../_components/management-delete-dialog";
import { ManagementIcon } from "../../../../_components/management-icon";
import { ManagementSection } from "../../../../_components/management-page";
import { ProductCardPreview } from "../../../../_components/storefront-preview";
import { saveProduct } from "../../actions";
import { ProductMediaFields, type ProductAsset } from "./product-media-form";

type Variant = { id: string; name: string; attributes: Record<string, unknown>; price_cents: number };
type Product = { id: string; name: string; slug: string; description: string; published: boolean; revision: number };
type Category = { id: string; name: string };
type Row = { key: number; id?: string; name: string; attributes: string; price: string };

const blank = (key: number): Row => ({ key, name: "", attributes: "", price: "" });

const choiceClass = "flex min-h-15 cursor-pointer items-start gap-3 rounded-control border border-border p-3 has-checked:border-primary has-checked:bg-selection";

export function ProductEditor({ product, initialVariants, initialAssets, categories, categoryIds, theme }: {
  product?: Product; initialVariants: (Variant & { is_default: boolean })[];
  initialAssets: ProductAsset[]; categories: Category[]; categoryIds: string[]; theme: Theme;
}) {
  const [message, action, pending] = useActionState(saveProduct, "");
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message && !pending) feedback.current?.focus();
  }, [message, pending]);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<ProductAsset[]>([]);
  const [previewFeatured, setPreviewFeatured] = useState(false);
  const [name, setName] = useState(product?.name ?? "");
  const [customSlug, setCustomSlug] = useState(product?.slug);
  const urlDetails = useRef<HTMLDetailsElement>(null);
  const slug = customSlug ?? suggestProductSlug(name);
  const [description, setDescription] = useState(product?.description ?? "");
  const [published, setPublished] = useState(product?.published ?? false);
  const [selected, setSelected] = useState(categoryIds);
  const [simple, setSimple] = useState(!product || initialVariants.some((variant) => variant.is_default));
  const [confirmSimple, setConfirmSimple] = useState(false);
  const [rows, setRows] = useState<Row[]>(() => initialVariants.length ? initialVariants.map((variant, key) => ({
    key, id: variant.id, name: variant.name,
    price: (variant.price_cents / 100).toFixed(2).replace(".", ","),
    attributes: Object.entries(variant.attributes).map(([attribute, value]) => attribute + ": " + String(value)).join("\n"),
  })) : [blank(0)]);
  const sequence = useRef(rows.length);
  const visible = simple ? rows.slice(0, 1) : rows;
  const preview: CatalogItem = {
    id: "preview", slug: slug || "vista-previa", name: name.trim() || "Nombre del producto", description,
    variants: visible.flatMap((row, index) => {
      const price = priceCents(row.price.trim());
      if (price === undefined) return [];
      return [{
        id: String(row.key), name: simple ? "Estándar" : row.name.trim() || `Variante ${index + 1}`,
        attributes: simple ? {} : parseVariantAttributes(row.attributes.trim()) ?? {},
        price_cents: price, original_price_cents: price, is_default: simple, available: true,
      }];
    }),
    media: (product ? initialAssets : images).flatMap(({ id, kind, alt_text }) =>
      kind ? [{ id, kind, alt_text, src: `/gestion/media/${id}` }] : []),
  };

  function change(key: number, update: Partial<Row>) {
    setRows((current) => current.map((row) => row.key === key ? { ...row, ...update } : row));
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <form action={action} className="grid min-w-0 gap-4">
        {product && <><input type="hidden" name="id" value={product.id} /><input type="hidden" name="revision" value={product.revision} /></>}
        <ManagementSection title="Datos del producto" actions={<TextLink href="#vista-previa-producto" className="text-sm lg:hidden">Ver vista previa</TextLink>}>
          <label className="grid gap-1">Nombre
            <Input name="name" required maxLength={160} placeholder="Ej. Bolsa de lino" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="grid gap-1">Descripción
            <textarea className="ui-field min-h-24 px-3 py-2" name="description" maxLength={8000}
              value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <details ref={urlDetails} className="rounded-control border border-border bg-muted p-3">
            <summary className="cursor-pointer text-sm font-medium [overflow-wrap:anywhere]">
              Enlace del producto
              {slug && <span className="ms-2 font-normal text-muted-foreground">/catalogo/{slug}</span>}
            </summary>
            <label className="mt-3 grid gap-1 text-sm">Slug
              <Input name="slug" required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug}
                onInvalid={() => { if (urlDetails.current) urlDetails.current.open = true; }}
                onChange={(event) => setCustomSlug(event.target.value)} />
            </label>
            <p className="mt-1 text-sm text-muted-foreground">{product ? "Si cambiás el slug, cambia el enlace publicado."
              : "Se genera a partir del nombre. Podés editarlo antes de guardar."}</p>
            {!product && customSlug !== undefined && <Button variant="secondary" className="mt-2" onClick={() => setCustomSlug(undefined)}>Usar sugerencia</Button>}
          </details>
          {categories.length > 0 && <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 font-semibold">Categorías</legend>
            {categories.map((category) => (
              <label key={category.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-border px-3 has-checked:border-primary has-checked:bg-selection">
                <input type="checkbox" name="category" value={category.id} checked={selected.includes(category.id)}
                  onChange={(event) => setSelected((current) => event.target.checked
                    ? [...current, category.id] : current.filter((id) => id !== category.id))} />
                {category.name}
              </label>
            ))}
          </fieldset>}
        </ManagementSection>
        {!product && <ManagementSection id="fotos-producto" title="Fotos" description="Subí al menos una foto. La primera será la imagen principal.">
          <ProductMediaFields items={images} setItems={setImages} onPending={setUploading} />
        </ManagementSection>}
        <ManagementSection title="Precio y variantes">
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">Tipo de producto</legend>
            <label className={choiceClass}>
              <input type="radio" name="mode" value="simple" checked={simple} className="mt-1"
                onChange={() => { if (rows.length > 1) setConfirmSimple(true); else setSimple(true); }} />
              <span><strong className="block text-sm">Precio único</strong><span className="text-sm text-muted-foreground">Una sola opción para pedir.</span></span>
            </label>
            <label className={choiceClass}>
              <input type="radio" name="mode" value="variants" checked={!simple} className="mt-1" onChange={() => setSimple(false)} />
              <span><strong className="block text-sm">Con variantes</strong><span className="text-sm text-muted-foreground">Opciones como tamaño o color.</span></span>
            </label>
          </fieldset>
          <DialogRoot open={confirmSimple} onOpenChange={setConfirmSimple}>
            <DialogContent title="Cambiar a producto simple" description="Al guardar, se conservará la primera variante y se eliminarán las demás." initialFocus="title">
              <div className="flex flex-wrap gap-2">
                <DialogClose variant="secondary">Cancelar</DialogClose>
                <DialogClose variant="destructive" onClick={() => setSimple(true)}>Cambiar a simple</DialogClose>
              </div>
            </DialogContent>
          </DialogRoot>
          {simple && initialVariants.length > 1 && <p role="status">Al guardar como simple se conservará solo la primera variante.</p>}
          <input type="hidden" name="variantCount" value={visible.length} />
          {visible.map((row, index) => (
            <fieldset key={row.key} className="grid gap-3 rounded-lg border border-current/20 p-4">
              <legend className="px-1 font-semibold">{simple ? "Precio" : "Variante " + (index + 1)}</legend>
              <input type="hidden" name={"variant-" + index + "-id"} value={row.id ?? ""} />
              {!simple && <>
                <label className="grid gap-1">Nombre de variante
                  <Input name={"variant-" + index + "-name"} required maxLength={160} value={row.name}
                    onChange={(event) => change(row.key, { name: event.target.value })} />
                </label>
                <label className="grid gap-1">Atributos, uno por línea
                  <textarea className="ui-field min-h-20 px-3 py-2" name={"variant-" + index + "-attributes"}
                    placeholder="color: azul" value={row.attributes}
                    onChange={(event) => change(row.key, { attributes: event.target.value })} />
                </label>
              </>}
              <label className="grid gap-1">Precio en ARS
                <Input name={"variant-" + index + "-price"} inputMode="decimal" required value={row.price}
                  onChange={(event) => change(row.key, { price: event.target.value })} />
              </label>
              {!simple && <ManagementDeleteDialog className="justify-self-end"
                label={`Quitar variante ${row.name.trim() || index + 1}`} title="Quitar variante"
                description={`La variante «${row.name.trim() || index + 1}» se quitará al guardar el producto.`}
                confirmLabel="Quitar variante" onConfirm={() => setRows((current) => current.filter((entry) => entry.key !== row.key))} />}
            </fieldset>
          ))}
          {!simple && visible.length < 99 && <Button variant="secondary" className="gap-2" onClick={() => {
            const key = sequence.current++;
            setRows((current) => [...current, blank(key)]);
          }}><ManagementIcon name="plus" /> Agregar variante</Button>}
          {simple && visible.length === 0 && <Button variant="secondary" className="gap-2" onClick={() => {
            const key = sequence.current++;
            setRows([blank(key)]);
          }}><ManagementIcon name="plus" /> Agregar precio</Button>}
        </ManagementSection>
        <ManagementSection title="Publicación">
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">Estado</legend>
            <label className={choiceClass}>
              <input type="radio" name="published" value="" checked={!published} className="mt-1" onChange={() => setPublished(false)} />
              <span><strong className="block text-sm">Borrador</strong><span className="text-sm text-muted-foreground">Solo en Gestión.</span></span>
            </label>
            <label className={choiceClass}>
              <input type="radio" name="published" value="on" checked={published} className="mt-1" onChange={() => setPublished(true)} />
              <span><strong className="block text-sm">Publicado</strong><span className="text-sm text-muted-foreground">Visible en la tienda.</span></span>
            </label>
          </fieldset>
          {message && <p role="alert" ref={feedback} tabIndex={-1} className="text-sm text-danger-foreground">{message}</p>}
          {!product && images.length === 0 && <TextLink href="#fotos-producto" className="w-fit text-sm">
            Subí una foto para poder guardar.
          </TextLink>}
          <Button type="submit" className="w-fit gap-2" disabled={pending || uploading || (!product && images.length === 0)}>
            <ManagementIcon name="save" />
            {pending ? "Guardando…" : product ? "Guardar cambios" : published ? "Publicar producto" : "Guardar borrador"}
          </Button>
        </ManagementSection>
      </form>
      <aside id="vista-previa-producto" className="grid min-w-0 gap-3 rounded-card border border-border bg-card p-4 lg:sticky lg:top-4">
        <h2 className="font-semibold">Vista previa en vivo</h2>
        <div role="group" aria-label="Lugar en la tienda" className="flex flex-wrap gap-2">
          <Button type="button" variant={previewFeatured ? "primary" : "secondary"}
            aria-pressed={previewFeatured} onClick={() => setPreviewFeatured(true)}>Inicio</Button>
          <Button type="button" variant={previewFeatured ? "secondary" : "primary"}
            aria-pressed={!previewFeatured} onClick={() => setPreviewFeatured(false)}>Catálogo</Button>
        </div>
        <ProductCardPreview theme={theme} entry={preview} featured={previewFeatured} />
        {product && <TextLink href="#multimedia" className="text-sm">Editar fotos y videos</TextLink>}
        {previewFeatured && <p className="text-sm text-muted-foreground">
          Para mostrarlo en Inicio, publicalo y agregalo a «Los destacados» en Contenido de portada.
        </p>}
      </aside>
    </div>
  );
}
