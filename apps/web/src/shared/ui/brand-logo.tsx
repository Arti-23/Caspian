import Image from "next/image";
import { logos, type StorefrontTheme } from "../theme/presets";

export function BrandLogo({ logo, alt }: { logo: StorefrontTheme["logo"]; alt: string }) {
  if (!logo) return null;

  return <Image {...logos[logo]} unoptimized alt={alt} className="h-auto w-32 rounded-card" />;
}
