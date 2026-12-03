import type { ReactNode } from "react";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { storefrontTheme } from "../../store-config";

export const metadata = { title: storefrontTheme.name };

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeScope theme={storefrontTheme}>
      <div className="min-h-dvh">{children}</div>
    </ThemeScope>
  );
}
