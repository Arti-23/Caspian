# Fundaciones del Design Lab

Inspección de DL-01 sobre `d564ce2` en `experiment/storefront-design-lab`. Las rutas de esta tabla son relativas a la raíz del repositorio.

| Área | Implementación existente | Punto de integración |
|---|---|---|
| Tienda | `apps/web/src/app/(storefront)/layout.tsx`, `page.tsx`, `catalogo/page.tsx`, `catalogo/[slug]/page.tsx` y `carrito/page.tsx` | Referencias de navegación y estados para inicio, catálogo, detalle y carrito. Los componentes `store-navigation`, `storefront-hero`, `product-tile`, `item-carousel` y `cart-drawer` viven en `_components/` del mismo grupo. |
| Marca | `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `apps/web/src/store-config.ts` y `apps/web/src/shared/theme/` | Mantener `es-AR`, DM Sans Variable y Lora Variable. Adoptar los tokens semánticos de Tailwind, los presets y `ThemeScope`. Usar `ThemePortal` cuando un overlay necesite mantener el tema de origen. |
| Primitivas y movimiento | `apps/web/src/shared/ui/` y `docs/design/README.md#ui-motion-and-interaction` | Reusar primitives de controles y foco. `dialog.tsx` ya usa el diálogo nativo y `motion-safe` para la transición del drawer. DL-04 puede extender el patrón con tokens compartidos y reglas de movimiento reducido. |
| Imágenes | `apps/web/public/brand/caspian.jpg`, `apps/web/src/shared/ui/brand-logo.tsx` y `apps/web/src/app/media/[id]/route.ts` | Reusar el logo local. Preparar fotos de producto sintéticas o aprobadas bajo `apps/web/public/design-playground/`. El handler de media y Supabase quedan fuera del recorrido del demo. |
| Catálogo | `apps/web/src/shared/catalog/product-selection.ts`, `public-filters.ts`, `public-catalog.ts` y `public-store.ts` | Reusar selección de variante, normalización de filtros y formato ARS en las fixtures de DL-03. Los loaders públicos consultan Supabase y se mantienen fuera del Playground. `catalogPageLink` apunta a `/catalogo`. Los enlaces de demo requieren su propia base. |
| Carrito | `apps/web/src/shared/cart/cart.ts`, `use-cart.ts`, `checkout.ts` y `apps/web/src/app/(storefront)/carrito/checkout-action.ts` | Reusar reglas de líneas, totales y ahorro en un store aislado. Inyectar storage en `createCart` solo con un adaptador que aísle la clave persistida `caspian-cart`, o con storage en memoria. `useCart` usa el singleton comercial. La revalidación servidor y los enlaces reales de WhatsApp quedan fuera del demo. |

## Aislamiento propuesto para DL-02

- Colocar el hub y las vistas bajo `apps/web/src/app/design-playground/`, como ruta hermana de `design-system`, fuera del layout `(storefront)` y de `/gestion`. Montar `ThemeScope` y el proveedor del carrito en el ámbito del laboratorio. Mantener una ruta por dirección y conservar el estado al navegar entre las vistas de esa dirección.
- Aplicar en el layout del Playground el patrón de `design-system/page.tsx` que llama a `notFound()` fuera de `NODE_ENV=development`. Exportar `privateMetadata` para `noindex, nofollow`. Verificar por HTTP que el hub y sus URLs anidadas abren en `next dev` y devuelven 404 con un build servido por `next start`. Mantenerlas fuera de `sitemap.ts` y de la navegación comercial. `proxy.ts` protege `/gestion` y su matcher no cubre el Playground.
- Servir en loopback con `pnpm dev`. Las composiciones deben funcionar con fixtures, incluso sin credenciales ni servicios locales. Usar memoria o persistencia por demo con una acción de reinicio que preserve el carrito de la tienda. Mantener imágenes sin datos sensibles, ya que los archivos de `public/` se sirven por URL aunque la página esté deshabilitada.
- Al agregar interacciones, comprobar rutas directas, navegación entre vistas, stock, filtros, selección, carrito y estados vacíos. Revisar con teclado, foco restaurado y movimiento reducido a 375, 390, 768, 1024 y 1440 px. Cada revisión debe indicar las comprobaciones efectivamente ejecutadas.

## Verificación

El workspace usa Node 24.19.0 y pnpm 11.1.2, confirmados en esta sesión. `package.json` expone `pnpm lint` (Oxlint), `pnpm typecheck` (generación de tipos Next y `tsc --noEmit`), `pnpm test` (Node `--test`) y `pnpm build` (Next). La suite `tests/` incluye carrito, checkout, variantes, filtros, tema, SEO, media y orquestación. `.github/workflows/ci.yml` ejecuta los cuatro gates para `develop` y PR de promoción a `prod`. Storybook se configura en `apps/web/.storybook/` y puede servir referencias de componentes en loopback.

- La primera llamada a `pnpm lint` activó la instalación automática de pnpm y terminó con código 1 por `ERR_PNPM_IGNORED_BUILDS` para `esbuild@0.28.2`. CI usa `pnpm install --frozen-lockfile --ignore-scripts` para instalar sin ejecutar scripts de dependencias.
- La invocación directa de Oxlint con los flags de `lint` terminó con código 0. Next `typegen` y `tsc --noEmit` terminaron con código 0.
- `node --test tests/*.test.mjs` falló por `spawn EPERM`. Sin aislamiento por proceso, el conjunto de carrito, checkout, variantes, filtros, tema y SEO pasó 14 de 14. La suite completa sin aislamiento obtuvo 37 aprobados, 19 fallidos y 4 omitidos. Los fallos incluyen invocaciones Git internas que el entorno rechazó con `EPERM`.
- `next build` compiló y falló con `spawn EPERM` al iniciar la fase TypeScript. La CLI `next dev` también falló al crear su proceso hijo. La API programática de Next en modo desarrollo sirvió `/design-system` con HTTP 200 en `127.0.0.1:3101`. Es evidencia HTTP del precedente existente. La revisión visual y de accesibilidad del Playground queda pendiente hasta que existan sus rutas.
