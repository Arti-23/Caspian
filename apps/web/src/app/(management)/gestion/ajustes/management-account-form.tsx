"use client";

import { useActionState } from "react";
import { Button } from "../../../../shared/ui/button";
import { Input } from "../../../../shared/ui/input";
import { ManagementIcon } from "../../_components/management-icon";
import { ManagementFeedback, ManagementFields } from "../../_components/management-page";
import { createManagementAccount } from "./management-account-actions";

export function ManagementAccountForm() {
  const [result, create, pending] = useActionState(createManagementAccount, {});

  return <form action={create} className="grid min-w-0 gap-3">
    <ManagementFields>
      <label className="grid gap-1">Correo electrónico
        <Input name="email" type="email" autoComplete="off" required maxLength={254} />
      </label>
      <label className="grid gap-1">Contraseña
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
      </label>
    </ManagementFields>
    <Button type="submit" disabled={pending} className="w-fit gap-2">
      <ManagementIcon name="plus" /> {pending ? "Creando…" : "Crear cuenta"}
    </Button>
    <ManagementFeedback success={!result.error && result.message} error={result.error && result.message} />
  </form>;
}
