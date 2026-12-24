"use client";

import type { ReactNode } from "react";
import { Button } from "../../../shared/ui/button";
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from "../../../shared/ui/dialog";
import { ManagementIcon } from "./management-icon";

type Confirmation =
  | { action: (form: FormData) => void | Promise<void>; fields: ReactNode; onConfirm?: never }
  | { onConfirm: () => void; action?: never; fields?: never };

export function ManagementDeleteDialog({ label, title, description, confirmLabel, disabled, className = "", triggerText, ...confirmation }: {
  label: string; title: string; description: string; confirmLabel: string;
  disabled?: boolean; className?: string; triggerText?: string;
} & Confirmation) {
  const confirm = <><ManagementIcon name="trash" /> {confirmLabel}</>;
  return <DialogRoot>
    <DialogTrigger variant="destructive" className={`${triggerText ? "gap-2" : "size-11 p-0!"} ${className}`}
      disabled={disabled} title={title} aria-label={label}><ManagementIcon name="trash" />{triggerText}</DialogTrigger>
    <DialogContent title={title} description={description} initialFocus="title">
      {confirmation.action ? <form action={confirmation.action} className="flex flex-wrap gap-2">
        {confirmation.fields}
        <DialogClose variant="secondary">Cancelar</DialogClose>
        <Button variant="destructive" type="submit" className="gap-2">{confirm}</Button>
      </form> : <div className="flex flex-wrap gap-2">
        <DialogClose variant="secondary">Cancelar</DialogClose>
        <DialogClose variant="destructive" className="gap-2" onClick={confirmation.onConfirm}>{confirm}</DialogClose>
      </div>}
    </DialogContent>
  </DialogRoot>;
}
