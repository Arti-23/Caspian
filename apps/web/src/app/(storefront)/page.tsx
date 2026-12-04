import { storefrontTheme } from "../../store-config";
import { BrandLogo } from "../../shared/ui/brand-logo";
import { TextLink } from "../../shared/ui/text-link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <BrandLogo logo={storefrontTheme.logo} alt="" />
      <h1 className="theme-heading text-4xl">{storefrontTheme.name}</h1>
      <TextLink href="/catalogo" className="mt-3 inline-block">Ver catálogo</TextLink>
    </main>
  );
}
