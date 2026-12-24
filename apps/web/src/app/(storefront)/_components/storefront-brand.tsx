import Image from "next/image";
import { logos, type StorefrontTheme } from "../../../shared/theme/presets";
import { BrandLogo } from "../../../shared/ui/brand-logo";
import s from "./storefront.module.css";

export function StorefrontBrand({ theme, logoSrc }: { theme: StorefrontTheme; logoSrc?: string }) {
  if (!logoSrc && theme.logo === "caspian") return <>
    <Image {...logos.caspian} alt="" className={s.wordmark} loading="eager" unoptimized />
    <Image src="/storefront/sewing-machine.svg" alt="" width={1030} height={780} className={s.brandIcon} unoptimized />
  </>;

  return <>
    {logoSrc ? <Image src={logoSrc} alt="" width={48} height={48} unoptimized className="size-12 shrink-0 object-contain" />
      : theme.logo && <span className="size-12 shrink-0"><BrandLogo logo={theme.logo} alt="" /></span>}
    <span className="theme-heading min-w-0 text-lg [overflow-wrap:anywhere] sm:text-2xl">{theme.name}</span>
  </>;
}
