import type { ReactNode } from "react";
import { managementTheme } from "../../shared/theme/presets";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { privateMetadata } from "../../shared/catalog/seo";
import { ManagementIcon } from "./_components/management-icon";
import { ManagementShell } from "./_components/management-shell";
import { signOut } from "./gestion/actions";

export const metadata = { title: "Store Management", ...privateMetadata };

export default function ManagementLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeScope theme={managementTheme}>
      <ManagementShell sessionAction={<form action={signOut}>
        <button type="submit" title="Cerrar sesión" className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-danger hover:text-danger-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:group-data-[sidebar-compact]/management:justify-center lg:group-data-[sidebar-compact]/management:px-0">
          <ManagementIcon name="logout" className="size-4!" />
          <span className="lg:group-data-[sidebar-compact]/management:sr-only">Cerrar sesión</span>
        </button>
      </form>}>{children}</ManagementShell>
    </ThemeScope>
  );
}
