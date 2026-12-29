"use client";

import { useId, useRef, useState } from "react";
import { affectsPrice } from "../../../../../../shared/catalog/product-pricing";
import { representations } from "../../../../../../shared/catalog/attribute-display";
import type { AttributeDraft, CombinationError, OptionDraft } from "../../../../../../shared/catalog/product-combinations";
import styles from "./editor.module.css";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { ManagementDeleteDialog } from "../../../../_components/management-delete-dialog";
import { ManagementIcon } from "../../../../_components/management-icon";
import type { ProductAsset } from "./product-media-form";

function optionPlaceholder(kind: AttributeDraft["kind"], position: number) {
  if (position) return "Otra opción";
  if (kind === "dimensions") return "Ej. 40 × 40 cm";
  if (kind === "size") return "Ej. M";
  if (kind === "pattern") return "Ej. Rayas";
  return "Ej. Natural";
}

const shortcuts = [
  ["Color", "color"], ["Medidas", "dimensions"], ["Estampado", "pattern"],
] as const;

export function AttributeDisplayFields({ groups, images, onChange, error }: {
  error?: CombinationError;
  groups: AttributeDraft[];
  images: ProductAsset[];
  onChange: (groups: AttributeDraft[]) => void;
}) {
  const baseId = useId();
  const sequence = useRef(0);
  const focusField = useRef<string | null>(null);
  const [openGroup, setOpenGroup] = useState<string>();
  const [openOption, setOpenOption] = useState<string>();
  const uid = () => "new-" + sequence.current++;
  const option = (): OptionDraft => ({ uid: uid(), value: "" });

  function update(index: number, group: AttributeDraft) {
    onChange(groups.map((item, i) => i === index ? group : item));
  }

  function focusNewInput(input: HTMLInputElement | null) {
    if (input && focusField.current === input.id) {
      focusField.current = null;
      input.focus();
    }
  }

  function addGroup(key = "", kind: AttributeDraft["kind"] = "text") {
    const id = uid();
    const first = option();
    focusField.current = key ? baseId + "-option-" + first.uid : baseId + "-name-" + id;
    setOpenGroup(id);
    setOpenOption(undefined);
    onChange([...groups, { uid: id, key, kind, options: [first] }]);
  }

  return <div className="grid min-w-0 gap-3">
    {groups.map((group, index) => {
      const expanded = openGroup === group.uid;
      const starting = expanded && !group.sourceKey && group.options.length === 1 && !group.options[0].value.trim();
      const issue = !starting && error?.group === index ? error : undefined;
      const title = group.label || group.key.trim() || "Nuevo atributo";
      const panelId = baseId + "-group-" + group.uid;
      const kindLabel = representations.find(([key]) => key === group.kind)?.[1];
      const names = group.options.map(({ value }) => value.trim()).filter(Boolean);
      const summary = names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : "");

      function updateOption(id: string, patch: Partial<OptionDraft>) {
        update(index, { ...group, options: group.options.map((entry) => entry.uid === id ? { ...entry, ...patch } : entry) });
      }

      function addOption() {
        const empty = group.options.find(({ value }) => !value.trim());
        if (empty) {
          document.getElementById(baseId + "-option-" + empty.uid)?.focus();
          return;
        }
        const entry = option();
        focusField.current = baseId + "-option-" + entry.uid;
        setOpenOption(undefined);
        update(index, { ...group, options: [...group.options, entry] });
      }

      function move(from: number, to: number) {
        const options = [...group.options];
        const [entry] = options.splice(from, 1);
        options.splice(to, 0, entry);
        update(index, { ...group, options });
      }

      return <div key={group.uid} className={"min-w-0 rounded-control border " + (issue ? "border-danger-foreground" : "border-border")}>
        <button type="button" aria-expanded={expanded} aria-controls={panelId}
          className="flex min-h-12 w-full items-center gap-2 rounded-control px-3 py-2 text-start hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          onClick={() => {
            setOpenGroup(expanded ? undefined : group.uid);
            setOpenOption(undefined);
          }}>
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <strong className="break-words font-semibold">{title}</strong>
              {!expanded && affectsPrice(group) && <span className="rounded-control bg-info px-2 py-0.5 text-xs font-medium text-primary">Define precio</span>}
            </span>
            {!expanded && issue && <span className="text-sm text-danger-foreground">{issue.message}</span>}
            {!expanded && !issue && <span className="truncate text-xs text-muted-foreground">
              {names.length ? `${names.length} ${names.length === 1 ? "opción" : "opciones"} · ${summary}` : "Sin opciones"}
            </span>}
          </span>
          {kindLabel && kindLabel.toLocaleLowerCase("es") !== title.toLocaleLowerCase("es") &&
            <span className="max-w-[35%] text-end text-xs text-muted-foreground">{kindLabel}</span>}
          <ManagementIcon name="chevron" className={expanded ? "size-4 rotate-90" : "size-4"} />
        </button>
        <div id={panelId} hidden={!expanded} className={styles.optionPanel}>
          {expanded && <div className="grid min-w-0 gap-3 border-t border-border p-3">
            <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] items-end gap-2 [&>*]:min-w-0">
              <label className="grid gap-1 text-sm">Nombre del atributo
                <Input id={baseId + "-name-" + group.uid} ref={focusNewInput} value={group.label || group.key} aria-invalid={!!issue && issue.option === undefined && (!group.key.trim() || group.key.includes(":") || groups.some((other) =>
                  group !== other && group.key.trim().toLowerCase() === other.key.trim().toLowerCase()))}
                  aria-describedby={issue ? panelId + "-error" : undefined} placeholder="Ej. Color" maxLength={60}
                  onChange={(event) => update(index, { ...group, key: event.currentTarget.value, label: undefined })} />
              </label>
              <label className="grid gap-1 text-sm">Tipo
                <select className="ui-field min-h-11 w-full min-w-0 px-2" value={group.kind} onChange={(event) => {
                  const kind = representations.find(([key]) => key === event.currentTarget.value)?.[0];
                  if (kind) update(index, { ...group, kind });
                }}>
                  {representations.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
            <label className={styles.priceRule}>
              <input type="checkbox" checked={affectsPrice(group)}
                onChange={(event) => update(index, { ...group, affectsPrice: event.currentTarget.checked })} />
              Influye en el precio
            </label>
            {issue && <p id={panelId + "-error"} role="status" className="text-sm text-danger-foreground [overflow-wrap:anywhere]">
              {issue.message}
            </p>}
            <div className="grid min-w-0 gap-1.5">
              <h3 className="text-sm font-semibold">Opciones</h3>
              <ol className="grid min-w-0 divide-y divide-border">
                {group.options.map((entry, position) => {
                  const detailsOpen = openOption === entry.uid;
                  const detailsId = baseId + "-details-" + entry.uid;
                  const optionName = entry.value.trim() || `opción ${position + 1}`;
                  return <li key={entry.uid} className="min-w-0 py-2">
                    <div className={styles.optionRow}>
                      {group.kind === "color" && <input type="color" aria-label={"Muestra de color de " + optionName}
                        title="Elegir muestra de color" className={styles.color} value={entry.swatch || "#d6c1a1"}
                        data-empty={!entry.swatch || undefined}
                        onChange={(event) => updateOption(entry.uid, { swatch: event.currentTarget.value })} />}
                      <Input id={baseId + "-option-" + entry.uid} ref={focusNewInput} aria-label={`Nombre de opción ${position + 1}`}
                        value={entry.value} aria-invalid={issue?.option === position}
                        aria-describedby={issue?.option === position ? panelId + "-error" : undefined}
                        placeholder={optionPlaceholder(group.kind, position)} maxLength={160}
                        className="min-w-0"
                        onChange={(event) => updateOption(entry.uid, { value: event.currentTarget.value })}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                          event.preventDefault();
                          addOption();
                        }} />
                      <button type="button" className={styles.iconButton}
                        aria-label={`Detalles de ${optionName}`} title="Detalles de la opción"
                        aria-expanded={detailsOpen} aria-controls={detailsId}
                        onClick={() => setOpenOption(detailsOpen ? undefined : entry.uid)}>
                        <ManagementIcon name="settings" className="size-4" />
                      </button>
                      <ManagementDeleteDialog label={"Quitar " + optionName} title="Quitar opción" className={styles.remove}
                        description={"También se quitarán las variantes de «" + optionName + "» y sus precios al guardar."}
                        confirmLabel="Quitar opción" onConfirm={() => {
                          setOpenOption(undefined);
                          update(index, { ...group, options: group.options.filter((item) => item.uid !== entry.uid) });
                        }} />
                    </div>
                    <div id={detailsId} hidden={!detailsOpen}>
                      {detailsOpen && <div className="mt-2 grid min-w-0 gap-2 rounded-control bg-muted p-2.5 text-sm">
                        <label className="grid gap-1">Descripción opcional
                          <Input value={entry.description ?? ""} maxLength={160}
                            onChange={(event) => updateOption(entry.uid, { description: event.currentTarget.value })} />
                        </label>
                        {group.kind === "color" && <div className="flex flex-wrap items-center gap-2">
                          <label className="flex min-h-11 flex-wrap items-center gap-2">Color (hex)
                            <Input key={entry.swatch} defaultValue={entry.swatch ?? ""} placeholder="#d6c1a1"
                              className="w-28! font-mono" maxLength={7}
                              onChange={(event) => {
                                const value = event.currentTarget.value;
                                if (/^#[a-f0-9]{6}$/i.test(value)) updateOption(entry.uid, { swatch: value });
                              }}
                              onBlur={(event) => { event.currentTarget.value = entry.swatch ?? ""; }} />
                          </label>
                          {entry.swatch && <Button variant="secondary" onClick={() => updateOption(entry.uid, { swatch: undefined })}>Quitar muestra</Button>}
                        </div>}
                        {group.kind === "pattern" && <label className="grid gap-1">Imagen de estampado
                          <select className="ui-field min-h-11 w-full min-w-0 px-3" value={images.some((image) => image.id === entry.imageId) ? entry.imageId : ""}
                            onChange={(event) => updateOption(entry.uid, { imageId: event.currentTarget.value || undefined })}>
                            <option value="">Sin imagen propia</option>
                            {images.map((image, photoIndex) => <option key={image.id} value={image.id}>
                              {image.alt_text || "Foto " + (photoIndex + 1)}
                            </option>)}
                          </select>
                        </label>}
                        <div className="flex flex-wrap justify-end gap-2">
                          {group.options.length > 1 && <>
                            <Button variant="secondary" className="size-11 p-0!" disabled={position === 0}
                              aria-label={`Subir ${optionName}`} onClick={() => move(position, position - 1)}>
                              <ManagementIcon name="up" className="size-4" />
                            </Button>
                            <Button variant="secondary" className="size-11 p-0!" disabled={position === group.options.length - 1}
                              aria-label={`Bajar ${optionName}`} onClick={() => move(position, position + 1)}>
                              <ManagementIcon name="down" className="size-4" />
                            </Button>
                          </>}
                        </div>
                      </div>}
                    </div>
                  </li>;
                })}
              </ol>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="secondary" className="gap-2" onClick={addOption}>
                <ManagementIcon name="plus" className="size-4" /> Agregar opción
              </Button>
              <ManagementDeleteDialog label={`Quitar atributo ${title}`} title="Quitar atributo"
                description="Se conservará el primer precio de cada combinación restante. Las variantes que se repitan se quitarán al guardar."
                confirmLabel="Quitar atributo" onConfirm={() => {
                  setOpenGroup(undefined);
                  setOpenOption(undefined);
                  onChange(groups.filter((entry) => entry.uid !== group.uid));
                }} />
            </div>
          </div>}
        </div>
      </div>;
    })}
    {groups.length < 50 && <div className="flex flex-wrap items-center gap-2">
      {shortcuts.filter(([name]) => !groups.some(({ key }) => key.trim().toLowerCase() === name.toLowerCase()))
        .map(([name, kind]) => <button key={kind} type="button" className={styles.shortcut}
          onClick={() => addGroup(name, kind)}>
          <ManagementIcon name="plus" className="size-4!" /> {name}
        </button>)}
      <button type="button" className={styles.link} aria-label="Agregar atributo" onClick={() => addGroup()}>
        <ManagementIcon name="plus" className="size-4!" /> Otro atributo
      </button>
    </div>}
  </div>;
}
