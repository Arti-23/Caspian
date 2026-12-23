import type { ReactNode } from "react";
import "@fontsource-variable/lora/wght-italic.css";
import Image from "next/image";
import Link from "next/link";
import { ThemeScope } from "../../shared/theme/theme-scope";
import { loadPublicStore } from "../../shared/catalog/public-store";
import { BrandLogo } from "../../shared/ui/brand-logo";
import { logos } from "../../shared/theme/presets";
import { CartDrawer } from "./_components/cart-drawer";
import { StoreNavigation } from "./_components/store-navigation";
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
              {caspianWordmark ? <>
                <span className={s.wordmark}><Image {...logos.caspian} alt="" loading="eager" unoptimized /></span>
                <Image src="/storefront/sewing-machine.svg" alt="" width={1030} height={780} className={s.brandIcon} unoptimized />
              </> : <>
                {logoId ? <Image src={"/media/" + logoId} alt="" width={48} height={48} unoptimized className="size-12 shrink-0 object-contain" />
                  : theme.logo && <span className="size-12 shrink-0"><BrandLogo logo={theme.logo} alt="" /></span>}
                <span className="theme-heading min-w-0 text-lg [overflow-wrap:anywhere] sm:text-2xl">{theme.name}</span>
              </>}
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
