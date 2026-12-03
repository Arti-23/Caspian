import { resolveStorefrontTheme, type StorefrontConfig } from "./shared/theme/resolve.ts";

const config: StorefrontConfig = { version: 1 };

export const storefrontTheme = resolveStorefrontTheme(config);
