import addonA11y from "@storybook/addon-a11y";
import { definePreview } from "@storybook/nextjs-vite";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/lora";
import "../src/app/globals.css";
import { managementTheme } from "../src/shared/theme/presets";
import { ThemeScope } from "../src/shared/theme/theme-scope";
import { storefrontTheme } from "../src/store-config";

export default definePreview({
  addons: [addonA11y()],
  globalTypes: {
    area: {
      description: "Tema de Caspian que se aplica a la historia",
      toolbar: {
        title: "Tema",
        icon: "paintbrush",
        items: [
          { value: "storefront", title: "Caspian · Storefront" },
          { value: "management", title: "Caspian · Store Management" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { area: "storefront" },
  parameters: {
    layout: "fullscreen",
    backgrounds: { disable: true },
    a11y: { options: { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"] } },
    viewport: {
      options: {
        mobile320: { name: "Móvil · 320 px", styles: { width: "320px", height: "720px" }, type: "mobile" },
        desktop: { name: "Escritorio", styles: { width: "1280px", height: "800px" }, type: "desktop" },
      },
    },
  },
  decorators: [
    (Story, context) => (
      <ThemeScope theme={context.globals.area === "management" ? managementTheme : storefrontTheme}>
        <main lang="es-AR" className="grid min-h-dvh place-items-center p-4 sm:p-8">
          <div className="min-w-0 max-w-full">
            <Story />
          </div>
        </main>
      </ThemeScope>
    ),
  ],
});
