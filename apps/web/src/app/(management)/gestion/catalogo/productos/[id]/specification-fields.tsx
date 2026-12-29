"use client";

import { useRef, useState } from "react";
import { Button } from "../../../../../../shared/ui/button";
import { Input } from "../../../../../../shared/ui/input";
import { ManagementFields } from "../../../../_components/management-page";
import { ManagementDeleteDialog } from "../../../../_components/management-delete-dialog";
import { ManagementIcon } from "../../../../_components/management-icon";

export function SpecificationFields({ initial, onChange, variant = false }: {
  initial?: Record<string, string | number>;
  variant?: boolean;
  onChange: (value: string) => void;
}) {
  const [rows, setRows] = useState(() => Object.entries(initial ?? {}).map(([label, value], id) => ({
    id, label, value: String(value),
  })));
  const sequence = useRef(rows.length);

  function update(next: typeof rows) {
    setRows(next);
    onChange(next.filter(({ label, value }) => label.trim() || value.trim())
      .map(({ label, value }) => label.trim() + ": " + value.trim()).join("\n"));
  }

  return <fieldset className="grid min-w-0 gap-2">
    <legend className="mb-1 font-semibold">{variant ? "Características de esta variante" : "Características generales"}</legend>
    {!variant && <p className="text-sm text-muted-foreground">Los atributos se agregan a la ficha automáticamente.</p>}
    {rows.map((row, index) => <div key={row.id} className="flex min-w-0 items-end gap-2">
      <div className="min-w-0 flex-1">
        <ManagementFields>
          <label className="grid gap-1">Característica
            <Input placeholder="Ej. Material" maxLength={60}
              aria-invalid={rows.some((item) => item.id !== row.id && !!row.label.trim() &&
                item.label.trim().toLowerCase() === row.label.trim().toLowerCase())} value={row.label}
              onChange={(event) => {
                const label = event.currentTarget.value.replaceAll(":", "");
                update(rows.map((item) => item.id === row.id ? { ...item, label } : item));
              }} />
          </label>
          <label className="grid gap-1">Valor
            <Input placeholder="Ej. Lino" maxLength={160} value={row.value}
              onChange={(event) => {
                const value = event.currentTarget.value;
                update(rows.map((item) => item.id === row.id ? { ...item, value } : item));
              }} />
          </label>
        </ManagementFields>
      </div>
      <ManagementDeleteDialog className="shrink-0" label={`Quitar característica técnica ${index + 1}`}
        title="Quitar característica técnica" description="Se quitará de la ficha al guardar el producto."
        confirmLabel="Quitar característica" onConfirm={() => update(rows.filter(({ id }) => id !== row.id))} />
    </div>)}
    <Button variant="secondary" className="w-fit gap-2 text-sm" disabled={rows.length >= 50} onClick={() => update([...rows, { id: sequence.current++, label: "", value: "" }])}>
      <ManagementIcon name="plus" /> Agregar característica
    </Button>
  </fieldset>;
}
