import preview from "../.storybook/preview";
import { BrandLogo } from "../src/shared/ui/brand-logo";
import { storefrontTheme } from "../src/store-config";
import { VariantGallery } from "./variant-gallery";

const meta = preview.meta({ title: "Componentes/Logo", component: BrandLogo });

const brand = { logo: storefrontTheme.logo, alt: storefrontTheme.name };
const decorative = { logo: storefrontTheme.logo, alt: "" };

export const Default = meta.story({
  name: "default",
  args: brand,
  render: () => <VariantGallery items={[
    { label: "Logo con texto alternativo", content: <BrandLogo {...brand} /> },
    { label: "Logo junto al nombre", content: <><BrandLogo {...decorative} /><p>{storefrontTheme.name}</p></> },
  ]} />,
});

export const Caspian = meta.story({ args: brand });
export const Decorativo = meta.story({
  args: decorative,
  render: (args) => <><BrandLogo {...args} /><p>{storefrontTheme.name}</p></>,
});
