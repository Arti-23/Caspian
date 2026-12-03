import type { ReactNode } from "react";
import { managementTheme } from "../../shared/theme/presets";
import { ThemeScope } from "../../shared/theme/theme-scope";

export const metadata = { title: "Store Management" };

export default function ManagementLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeScope theme={managementTheme}>
      <div className="min-h-dvh">{children}</div>
    </ThemeScope>
  );
}
