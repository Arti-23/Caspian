import { storefrontTheme } from "../../store-config";
import { BrandLogo } from "../../shared/ui/brand-logo";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <BrandLogo logo={storefrontTheme.logo} alt="" />
      <h1 className="theme-heading text-4xl">{storefrontTheme.name}</h1>
      <p className="mt-3">Estamos preparando la tienda.</p>
    </main>
  );
}
