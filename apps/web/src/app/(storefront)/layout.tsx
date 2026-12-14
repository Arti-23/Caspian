import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { BrandLogo } from "../../shared/ui/brand-logo";
import { CartDrawer } from "./_components/cart-drawer";
import { StoreNavigation } from "./_components/store-navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { theme } = await loadPublicStore();
  return { title: { default: theme.name, template: `%s | ${theme.name}` } };
}

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  const { theme, logoId } = await loadPublicStore();
  return (
    <ThemeScope theme={theme}>
      <CartDrawer>
        <div className="flex min-h-dvh flex-col">
          <a href="#contenido" className="ui-link sr-only bg-card px-4 py-3 focus:not-sr-only focus:absolute focus:z-10">Saltar al contenido</a>
          <header className="border-b border-border bg-card">
            <div className="mx-auto grid max-w-7xl gap-1 px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-8">
              <Link href="/" className="flex w-fit max-w-full items-center gap-3 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                {(logoId || theme.logo) && <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-control bg-card">
                  {logoId ? <Image src={"/media/" + logoId} alt="" width={48} height={48} unoptimized className="size-12 object-contain" />
                    : <BrandLogo logo={theme.logo} alt="" />}
                </span>}
                <span className="theme-heading min-w-0 text-xl [overflow-wrap:anywhere] sm:text-2xl">{theme.name}</span>
              </Link>
              <StoreNavigation />
            </div>
          </header>
          <div id="contenido" tabIndex={-1} className="flex-1">{children}</div>
          <footer className="mt-12 border-t border-border bg-card">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-6 sm:px-8">
              <p className="theme-heading text-lg">{theme.name}</p>
              <Link href="/catalogo" className="ui-link inline-flex min-h-11 items-center text-sm">Explorar catálogo</Link>
            </div>
          </footer>
        </div>
      </CartDrawer>
    </ThemeScope>
  );
}
