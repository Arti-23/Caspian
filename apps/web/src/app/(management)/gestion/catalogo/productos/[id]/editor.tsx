"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { saveProduct } from "../../actions";

type Variant = { id: string; name: string; attributes: Record<string, unknown>; price_cents: number; available: boolean };
type Product = { id: string; name: string; slug: string; description: string; published: boolean; revision: number };
type Category = { id: string; name: string };
type Row = { key: number; id?: string; name: string; attributes: string; price: string; available: boolean };

const blank = (key: number): Row => ({ key, name: "", attributes: "", price: "", available: false });

export function ProductEditor({ product, initialVariants, categories, categoryIds }: {
  product?: Product; initialVariants: (Variant & { is_default: boolean })[];
  categories: Category[]; categoryIds: string[];
}) {
  const [message, action, pending] = useActionState(saveProduct, "");
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [published, setPublished] = useState(product?.published ?? false);
  const [selected, setSelected] = useState(categoryIds);
  const [simple, setSimple] = useState(!product || initialVariants.some((variant) => variant.is_default));
  const [rows, setRows] = useState<Row[]>(() => initialVariants.length ? initialVariants.map((variant, key) => ({
    key, id: variant.id, name: variant.name, available: variant.available,
    price: (variant.price_cents / 100).toFixed(2).replace(".", ","),
    attributes: Object.entries(variant.attributes).map(([attribute, value]) => attribute + ": " + String(value)).join("\n"),
  })) : [blank(0)]);
  const sequence = useRef(rows.length);
  const visible = simple ? rows.slice(0, 1) : rows;

  function change(key: number, update: Partial<Row>) {
    setRows((current) => current.map((row) => row.key === key ? { ...row, ...update } : row));
  }

  return (
    <form action={action} className="grid max-w-2xl gap-5">
      {product && <><input type="hidden" name="id" value={product.id} /><input type="hidden" name="revision" value={product.revision} /></>}
      <label className="grid gap-1">Nombre<Input name="name" required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label className="grid gap-1">Slug
        <Input name="slug" required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} onChange={(event) => setSlug(event.target.value)} />
      </label>
      <label className="grid gap-1">Descripción
        <textarea className="ui-field min-h-24 px-3 py-2" name="description" maxLength={8000}
          value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      {categories.length > 0 && <fieldset className="grid gap-2">
        <legend className="font-semibold">Categorías</legend>
        {categories.map((category) => (
          <label key={category.id} className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="category" value={category.id} checked={selected.includes(category.id)}
              onChange={(event) => setSelected((current) => event.target.checked
                ? [...current, category.id] : current.filter((id) => id !== category.id))} />
            {category.name}
          </label>
        ))}
      </fieldset>}
      <label className="grid gap-1">Tipo de producto
        <select className="ui-field min-h-11 px-3 py-2" name="mode" value={simple ? "simple" : "variants"}
          onChange={(event) => setSimple(event.target.value === "simple")}>
          <option value="simple">Simple</option><option value="variants">Con variantes</option>
        </select>
      </label>
      {simple && initialVariants.length > 1 && <p role="status">Al guardar como simple se conservará solo la primera variante.</p>}
      <input type="hidden" name="variantCount" value={visible.length} />
      {visible.map((row, index) => (
        <fieldset key={row.key} className="grid gap-3 rounded-lg border border-current/20 p-4">
          <legend className="px-1 font-semibold">{simple ? "Precio y disponibilidad" : "Variante " + (index + 1)}</legend>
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
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name={"variant-" + index + "-available"} checked={row.available}
              onChange={(event) => change(row.key, { available: event.target.checked })} /> Disponible
          </label>
          {!simple && <Button variant="secondary" onClick={() => setRows((current) => current.filter((entry) => entry.key !== row.key))}>
            Quitar variante
          </Button>}
        </fieldset>
      ))}
      {!simple && visible.length < 99 && <Button variant="secondary" onClick={() => {
        const key = sequence.current++;
        setRows((current) => [...current, blank(key)]);
      }}>Agregar variante</Button>}
      {simple && visible.length === 0 && <Button variant="secondary" onClick={() => {
        const key = sequence.current++;
        setRows([blank(key)]);
      }}>Agregar precio y disponibilidad</Button>}
      <label className="flex min-h-11 items-center gap-2">
        <input name="published" type="checkbox" checked={published}
          onChange={(event) => setPublished(event.target.checked)} /> Publicado
      </label>
      {message && <p role="alert">{message}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar producto"}</Button>
    </form>
  );
}
