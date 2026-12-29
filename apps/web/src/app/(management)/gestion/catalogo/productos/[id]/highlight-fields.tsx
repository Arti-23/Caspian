"use client";

import { useRef, useState } from "react";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { ManagementDeleteDialog } from "../../../../_components/management-delete-dialog";
import { ManagementIcon } from "../../../../_components/management-icon";

export function HighlightFields({ initialValue, onChange }: { initialValue: string; onChange: (value: string) => void }) {
  const [rows, setRows] = useState(() => (initialValue ? initialValue.split(/\r?\n/u) : [])
    .map((text, id) => ({ id, text })));
  const nextId = useRef(rows.length);
  const group = useRef<HTMLFieldSetElement>(null);
  const focusRow = useRef<number | null>(null);

  function update(next: typeof rows) {
    setRows(next);
    onChange(next.map(({ text }) => text.trim()).filter(Boolean).join("\n"));
  }

  function add() {
    const empty = rows.find(({ text }) => !text.trim());
    if (empty) {
      group.current?.querySelector<HTMLInputElement>(`[data-highlight="${empty.id}"]`)?.focus();
      return;
    }
    const id = nextId.current++;
    focusRow.current = id;
    update([...rows, { id, text: "" }]);
  }

  return <fieldset ref={group} className="grid min-w-0 gap-2">
    <legend className="mb-1 font-semibold">Características destacadas</legend>
    {rows.length > 0 && <p className="text-sm text-muted-foreground">Aparecen como etiquetas junto a la descripción.</p>}
    {rows.length > 0 && <ul className="grid gap-2">
      {rows.map(({ id, text }, index) => {
        const remove = () => update(rows.filter((row) => row.id !== id));
        return <li key={id} className="flex min-w-0 items-center gap-2">
          <Input aria-label={`Característica destacada ${index + 1}`} data-highlight={id}
            placeholder={index === 0 ? "Ej. Funda desmontable" : "Ej. Hecho en lino"}
            maxLength={1200} value={text}
            ref={(element) => {
              if (element && focusRow.current === id) {
                focusRow.current = null;
                element.focus();
              }
            }}
            onChange={(event) => update(rows.map((row) => row.id === id ? { ...row, text: event.target.value } : row))}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              add();
            }} />
          {text.trim() ? <ManagementDeleteDialog label={`Quitar característica ${index + 1}`}
            title="Quitar característica" description="La etiqueta se quitará de la ficha cuando guardes el producto."
            confirmLabel="Quitar característica" onConfirm={remove} />
            : <Button variant="secondary" className="size-11 shrink-0 p-0!" aria-label={`Quitar característica ${index + 1}`} onClick={remove}>
              <ManagementIcon name="trash" />
            </Button>}
        </li>;
      })}
    </ul>}
    <Button variant="secondary" className="w-fit gap-2 text-sm" onClick={add}>
      <ManagementIcon name="plus" /> Agregar característica
    </Button>
  </fieldset>;
}
