import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, hasAccessibleContrast } from "../apps/web/src/shared/theme/contrast.ts";
import { caspianTheme, feedback, managementTheme } from "../apps/web/src/shared/theme/presets.ts";
import { resolveStorefrontTheme } from "../apps/web/src/shared/theme/resolve.ts";

test("los temas predefinidos conservan el contraste de texto, controles y foco", () => {
  for (const theme of [caspianTheme, managementTheme]) {
    assert.ok(hasAccessibleContrast(theme.palette));
  }
  for (const status of ["success", "warning", "danger", "info"]) {
    assert.ok(contrast(feedback[status], feedback[`${status}-foreground`]) >= 4.5, status);
  }
});

test("Caspian puede ajustar colores, logo y fuentes sin alterar gestión", () => {
  const before = structuredClone(managementTheme);
  const theme = resolveStorefrontTheme({
    version: 1,
    name: "  Caspian  ",
    logo: null,
    displayFont: "system-sans",
    bodyFont: "system-serif",
    colors: { primary: "#28554A", "primary-hover": "#21453C", "primary-active": "#18362E" },
  });

  assert.equal(theme.name, "Caspian");
  assert.equal(theme.logo, null);
  assert.equal(theme.displayFont, "system-sans");
  assert.equal(theme.bodyFont, "system-serif");
  assert.equal(theme.palette.primary, "#28554A");
  assert.equal(theme.palette.card, caspianTheme.palette.card);
  assert.deepEqual(managementTheme, before);
});

test("un ajuste parcial hereda el resto de la identidad", () => {
  const theme = resolveStorefrontTheme({ version: 1 });
  assert.equal(theme.displayFont, "lora");
  assert.equal(theme.displayWeight, 400);
  assert.equal(managementTheme.displayFont, "dm-sans");
  assert.deepEqual(resolveStorefrontTheme({ version: 1, displayFont: "system-serif" }), {
    ...caspianTheme,
    displayFont: "system-serif",
    displayWeight: 600,
  });
});

test("configuraciones inválidas o incompatibles conservan un preset completo", () => {
  for (const config of [
    undefined,
    null,
    { version: 0, name: "Anterior" },
    { version: 1, name: " " },
    { version: 1, colors: [] },
    { version: 1, name: "Inválida", colors: { primary: "#ffffff" } },
    { version: 1, colors: { background: "url(https://example.invalid)" } },
    { version: 1, colors: { foreground: "#000000" } },
    { version: 1, bodyFont: "__proto__" },
    { version: 1, logo: "https://example.invalid/logo.png" },
  ]) {
    assert.deepEqual(resolveStorefrontTheme(config), caspianTheme);
  }
});
