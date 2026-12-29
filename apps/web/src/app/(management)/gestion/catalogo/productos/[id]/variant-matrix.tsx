"use client";

import { useId, useState } from "react";
import { parseVariantAttributes, priceCents } from "../../../../../../shared/catalog/management-form";
import { setSharedPrice, type SharedPricing } from "../../../../../../shared/catalog/product-pricing";
import { formatCatalogPrice } from "../../../../../../shared/catalog/product-selection";
import type { VariantRow } from "../../../../../../shared/catalog/product-combinations";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { ManagementIcon } from "../../../../_components/management-icon";
import { ManagementDeleteDialog } from "../../../../_components/management-delete-dialog";
import type { ProductAsset } from "./product-media-form";
import { SpecificationFields } from "./specification-fields";
import styles from "./editor.module.css";

type PriceProps = { id?: string; value: string; onChange: (value: string) => void; label?: string; reviewed: boolean };

export function PriceField({ id, value, onChange, label, reviewed }: PriceProps) {
  const invalid = priceCents(value.trim()) === undefined && (reviewed || Boolean(value.trim()));
  return <label className="grid min-w-0 gap-1">
    {!label && <span>Precio en ARS</span>}
    <span className="relative block min-w-0">
      <span aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
      <Input id={id} aria-label={label} inputMode="decimal" value={value} placeholder="0,00" aria-invalid={invalid}
        className="min-w-0 ps-7! tabular-nums" onChange={(event) => onChange(event.currentTarget.value)} />
    </span>
    {invalid && !label && <span className="text-sm text-danger-foreground">Ingresá un precio, por ejemplo 12500,50.</span>}
  </label>;
}

function BatchPrice({ count, apply }: { count: number; apply: (price: string) => void }) {
  const [price, setPrice] = useState("");
  return <>
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <div className="min-w-0 flex-[1_1_8rem]">
        <PriceField value={price} onChange={setPrice} label="Precio común en ARS" reviewed={false} />
      </div>
      <Button className="px-3! text-sm" disabled={priceCents(price.trim()) === undefined}
        onClick={() => { apply(price.trim()); setPrice(""); }}>
        {count ? "Aplicar a " + count : "Aplicar a todas"}
      </Button>
    </div>
    {price.trim() && priceCents(price.trim()) === undefined &&
      <p className="text-sm text-danger-foreground">Ingresá el precio sin separar los miles, por ejemplo 12500,50.</p>}
  </>;
}

function SharedPriceFields({ pricing, rows, setRows, reviewed }: {
  pricing: SharedPricing; rows: VariantRow[]; setRows: (rows: VariantRow[]) => void; reviewed: boolean;
}) {
  const baseId = useId();
  const [batch, setBatch] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const { axes, fields } = pricing;
  const title = axes.length ? "Precio por " + axes.join(" y ").toLocaleLowerCase("es") : "Precio único";
  const targets = picked.length ? fields.filter(({ keys }) => picked.includes(keys[0])) : fields;

  return <div className="grid min-w-0 gap-1 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-x-2">
      <h3 className="font-semibold [overflow-wrap:anywhere]">{title} (ARS)</h3>
      {fields.length > 1 && <button type="button" className={styles.link} aria-expanded={batch}
        onClick={() => { setBatch(!batch); setPicked([]); }}>
        {batch ? "Cancelar" : "Editar varios"}
      </button>}
    </div>
    {batch && <div className="grid gap-2 rounded-control bg-info p-3">
      <BatchPrice count={picked.length} apply={(price) => {
        setRows(setSharedPrice(rows, targets.flatMap(({ keys }) => keys), price));
        setBatch(false);
        setPicked([]);
      }} />
    </div>}
    <div className="grid min-w-0 divide-y divide-border">
      {fields.map(({ keys, label, value, conflicts }) => {
        const id = keys[0];
        const fieldId = baseId + "-price-" + id;
        const select = (price: string) => setRows(setSharedPrice(rows, keys, price));
        return <div className="grid min-w-0 gap-1 py-2" key={id}>
          <div className={styles.sharedPrice}>
            <label htmlFor={batch ? undefined : fieldId} className="flex min-h-11 min-w-0 items-center gap-2">
              {batch && <input type="checkbox" checked={picked.includes(id)} aria-label={"Seleccionar precio de " + label}
                onChange={(event) => setPicked(event.target.checked ? [...picked, id] : picked.filter((key) => key !== id))} />}
              <span className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
                {axes.length > 0 && <strong className="font-medium">{label}</strong>}
                <span className="text-xs text-muted-foreground">
                  {axes.length ? (keys.length === 1 ? "1 variante" : keys.length + " variantes") : "Para todas las variantes"}
                </span>
              </span>
            </label>
            <PriceField id={fieldId} value={value} onChange={select} label={axes.length ? "Precio de " + label : "Precio único en ARS"}
              reviewed={reviewed || !!conflicts.length} />
          </div>
          {!!conflicts.length && <div className="grid min-w-0 gap-1.5">
            <p className="text-danger-foreground">Estas variantes tienen distintos precios. Elegí uno o escribí otro.</p>
            <div className="flex flex-wrap gap-2">
              {conflicts.map((price) => {
                const cents = priceCents(price.trim());
                return cents !== undefined && <button type="button" key={price} className={styles.shortcut}
                  onClick={() => select(price)}>{formatCatalogPrice(cents)}</button>;
              })}
            </div>
          </div>}
        </div>;
      })}
    </div>
  </div>;
}

function PhotoPicker({ images, photo, onChange }: {
  images: ProductAsset[]; photo: string; onChange: (photo: string) => void;
}) {
  return <label className="grid min-w-0 gap-1 text-sm">Foto de la variante
    <select className="ui-field min-h-11 w-full min-w-0 px-2"
      value={images.some(({ id }) => photo === id) ? photo : ""} onChange={(event) => onChange(event.target.value)}>
      <option value="">Foto principal</option>
      {images.map((image, index) => <option key={image.id} value={image.id}>
        {image.alt_text || "Foto " + (index + 1)}
      </option>)}
    </select>
  </label>;
}

export function VariantMatrix({ rows, images, setRows, reviewed, generated, pricing, invalidDetails, onAdd, onRemove }: {
  rows: VariantRow[];
  images: ProductAsset[];
  setRows: (rows: VariantRow[]) => void;
  reviewed: boolean;
  generated: boolean;
  pricing?: SharedPricing;
  invalidDetails: Set<number>;
  onAdd: () => void;
  onRemove: (key: number) => void;
}) {
  const [expanded, setExpanded] = useState<number | undefined>(rows.find((row) => !row.name.trim())?.key);
  const [selected, setSelected] = useState<number[]>([]);
  const [photo, setPhoto] = useState("");
  const [showBatch, setShowBatch] = useState(false);
  const [showVariants, setShowVariants] = useState(false);
  const picked = rows.filter((row) => selected.includes(row.key));
  const allSelected = picked.length === rows.length;
  const offered = rows.filter(({ enabled }) => enabled).length;
  const invalidPrice = rows.some((row) => priceCents(row.price.trim()) === undefined && (row.price.trim() || reviewed));

  function apply(patch: Partial<VariantRow>) {
    const targets = picked.length ? picked : rows;
    setRows(rows.map((row) => targets.includes(row) ? { ...row, ...patch } : row));
  }

  function change(key: number, patch: Partial<VariantRow>) {
    setRows(rows.map((row) => row.key === key ? { ...row, ...patch } : row));
  }

  return <div className="grid min-w-0 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span role="status">{offered} de {rows.length} {rows.length === 1 ? "variante ofrecida" : "variantes ofrecidas"}</span>
      <button type="button" className={styles.link} disabled={!generated && rows.length >= 99} onClick={onAdd}>
        <ManagementIcon name={generated ? "edit" : "plus"} className="size-4!" />
        {generated ? "Editar atributos" : "Agregar variante"}
      </button>
    </div>
    {pricing && <SharedPriceFields key={pricing.axes.join("-")} pricing={pricing} rows={rows} setRows={setRows} reviewed={reviewed} />}
    {invalidPrice && <p role="status" className="text-sm text-danger-foreground">Revisá los precios marcados. Usá un importe como 12500,50.</p>}
    {!offered && <p role="status" className="text-sm text-danger-foreground">Para publicar, ofrecé al menos una variante.</p>}
    {pricing && <button type="button" className={styles.variantToggle} aria-expanded={showVariants}
      onClick={() => setShowVariants(!showVariants)}>
      Fotos y opciones por variante
      <ManagementIcon name="chevron" className={showVariants ? "size-4! -rotate-90" : "size-4! rotate-90"} />
    </button>}
    <div className={styles.variantList} hidden={!!pricing && !showVariants}>
      <div className="grid min-w-0 gap-2 rounded-control bg-info p-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <strong className="text-sm">{picked.length ? "Selección (" + picked.length + ")" : "Todas las variantes"}</strong>
          <button type="button" className={styles.link} aria-expanded={showBatch} onClick={() => setShowBatch(!showBatch)}>
            Más acciones <ManagementIcon name="chevron" className={showBatch ? "size-4! -rotate-90" : "size-4! rotate-90"} />
          </button>
        </div>
        {!pricing && <BatchPrice count={picked.length} apply={(price) => apply({ price })} />}
        {showBatch && <div className="grid min-w-0 gap-3 border-t border-border pt-3 text-sm">
          {!!images.length && <div className="flex min-w-0 flex-wrap items-end gap-2">
            <div className="min-w-0 flex-[1_1_10rem]">
              <PhotoPicker images={images} photo={photo} onChange={setPhoto} />
            </div>
            <Button variant="secondary" onClick={() => apply({ photo: images.some(({ id }) => id === photo) ? photo : "" })}>
              Aplicar foto
            </Button>
          </div>}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => apply({ enabled: true })}>Ofrecer</Button>
            <Button variant="secondary" onClick={() => apply({ enabled: false })}>Dejar de ofrecer</Button>
          </div>
        </div>}
      </div>
      <div className="grid min-w-0 divide-y divide-border text-sm" data-shared={!!pricing}>
        <div className={styles.matrixRow + " font-medium text-muted-foreground"}>
          <label className="grid min-h-11 cursor-pointer place-items-center">
            <input type="checkbox" aria-label="Seleccionar todas las variantes" checked={allSelected}
              ref={(input) => { if (input) input.indeterminate = !!picked.length && !allSelected; }}
              onChange={() => setSelected(allSelected ? [] : rows.map(({ key }) => key))} />
          </label>
          <span>Variante</span>
          {!pricing && <span>Precio (ARS)</span>}
        </div>
        {rows.map((row, index) => {
          const open = expanded === row.key;
          const name = row.name.trim() || "Variante " + (index + 1);
          const invalid = !row.name.trim() || invalidDetails.has(row.key);
          return <div key={row.key} className="grid min-w-0 gap-1">
            <div className={styles.matrixRow} data-selected={selected.includes(row.key) || undefined}>
              <label className="grid min-h-11 cursor-pointer place-items-center">
                <input type="checkbox" aria-label={"Seleccionar " + name} checked={selected.includes(row.key)}
                  onChange={(event) => setSelected(event.currentTarget.checked
                    ? [...selected, row.key] : selected.filter((key) => key !== row.key))} />
              </label>
              <button type="button" className="grid min-h-11 min-w-0 content-center gap-0.5 text-start hover:text-primary"
                aria-expanded={open} onClick={() => setExpanded(open ? undefined : row.key)}>
                <span className="font-medium [overflow-wrap:anywhere]">{name}</span>
                {invalid && <span className="text-xs text-danger-foreground">{!row.name.trim() ? "Falta el nombre" : "Revisá las características"}</span>}
                {!row.enabled && <span className="text-xs text-muted-foreground">No se ofrece</span>}
                {row.photo && images.some(({ id }) => id === row.photo) &&
                  <span className="text-xs text-muted-foreground">Foto {images.findIndex(({ id }) => id === row.photo) + 1}</span>}
              </button>
              {!pricing && <PriceField value={row.price} label={"Precio de " + name} reviewed={reviewed} onChange={(value) => change(row.key, { price: value })} />}
              <button type="button" className={styles.iconButton} aria-label={"Editar " + name} aria-expanded={open}
                onClick={() => setExpanded(open ? undefined : row.key)}>
                <ManagementIcon name="chevron" className={open ? "size-4! rotate-90" : "size-4!"} />
              </button>
            </div>
            <div hidden={!open} className={styles.rowDetails}>
              <label className="grid min-h-11 cursor-pointer items-center justify-start gap-2 [grid-template-columns:auto_1fr]">
                <input type="checkbox" checked={row.enabled} onChange={(event) => change(row.key, { enabled: event.target.checked })} />
                Ofrecer esta variante
              </label>
              <label className="grid gap-1">Nombre de variante
                <Input maxLength={160} value={row.name} aria-invalid={!row.name.trim()}
                  onChange={(event) => change(row.key, { name: event.target.value })} />
              </label>
              {!!images.length && <PhotoPicker images={images} photo={row.photo} onChange={(value) => change(row.key, { photo: value })} />}
              <SpecificationFields variant initial={parseVariantAttributes(row.specifics ?? "")} onChange={(value) => change(row.key, { specifics: value })} />
              {open && <ManagementDeleteDialog className="justify-self-end" triggerText="Quitar variante"
                label={"Quitar variante " + name} title="Quitar variante"
                description={"La variante «" + name + "» se quitará al guardar el producto."}
                confirmLabel="Quitar variante" onConfirm={() => {
                  setExpanded(undefined);
                  setSelected(selected.filter((key) => key !== row.key));
                  onRemove(row.key);
                }} />}
            </div>
          </div>;
        })}
      </div>
    </div>
  </div>;
}
