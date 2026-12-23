import type { ReactNode } from "react";
import { managementTheme } from "../../shared/theme/presets";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { privateMetadata } from "../../shared/catalog/seo";
import { Button } from "../../shared/ui/button";
import { ManagementShell } from "./_components/management-shell";
import { signOut } from "./gestion/actions";

export const metadata = { title: "Store Management", ...privateMetadata };

export default function ManagementLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeScope theme={managementTheme}>
      <ManagementShell sessionAction={<form action={signOut}>
        <Button type="submit" variant="secondary" className="text-sm">Cerrar sesión</Button>
      </form>}>{children}</ManagementShell>
    </ThemeScope>
  );
}
