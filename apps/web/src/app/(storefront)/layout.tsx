import type { ReactNode } from "react";
import "@fontsource-variable/lora/wght-italic.css";
import Image from "next/image";
import Link from "next/link";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { logos } from "../../shared/theme/presets";
import { CartDrawer } from "./_components/cart-drawer";
import { StoreNavigation } from "./_components/store-navigation";
import { StorefrontBrand } from "./_components/storefront-brand";
import s from "./_components/storefront.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { theme } = await loadPublicStore();
  return { title: { default: theme.name, template: `%s | ${theme.name}` } };
}

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  const { theme, logoId } = await loadPublicStore();
  const caspianWordmark = !logoId && theme.logo === "caspian";
  return (
    <ThemeScope theme={theme}>
      <CartDrawer>
        <div className={s.store}>
          <a href="#contenido" className="ui-link sr-only bg-card px-4 py-3 focus:not-sr-only focus:absolute focus:z-10">Saltar al contenido</a>
          <header className={s.masthead}>
            <Link href="/" className={s.brand} aria-label={theme.name + " · Inicio"}>
              <StorefrontBrand theme={theme} logoSrc={logoId ? "/media/" + logoId : undefined} />
            </Link>
            <StoreNavigation />
          </header>
          <div id="contenido" tabIndex={-1} className="flex-1">{children}</div>
          <footer className={s.footer}>
            <Link href="/" aria-label={theme.name + " · Inicio"}>
              {caspianWordmark ? <Image {...logos.caspian} alt="" unoptimized /> : <span className="theme-heading text-lg">{theme.name}</span>}
            </Link>
            <Link href="/catalogo" className={s.navLink}>Explorar catálogo</Link>
          </footer>
        </div>
      </CartDrawer>
    </ThemeScope>
  );
}
