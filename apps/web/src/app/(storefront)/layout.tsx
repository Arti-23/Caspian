import type { ReactNode } from "react";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { loadPublicStore } from "../../shared/catalog/public-store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await loadPublicStore()).theme.name };
}

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  const { theme } = await loadPublicStore();
  return (
    <ThemeScope theme={theme}>
      <div className="min-h-dvh">{children}</div>
    </ThemeScope>
  );
}
