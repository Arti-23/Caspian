# Storybook de Caspian

La revisión original definía un muestrario local. Storybook agrega un catálogo de componentes aislados y un panel de accesibilidad para revisar estados antes de componer pantallas. Se ejecuta desde `apps/web`, con Storybook 11, Next.js con Vite y las fuentes, tokens y componentes que usa la tienda. [Storybook para Next.js](https://storybook.js.org/docs/get-started/frameworks/nextjs-vite)

## Abrir el catálogo

Desde la raíz de Caspian, con las dependencias instaladas:

```powershell
corepack.cmd pnpm install --frozen-lockfile
npm.cmd --prefix apps/web run storybook
```

Abrí [Storybook local](http://127.0.0.1:6006). En la barra de herramientas, **Tema** alterna la tienda y Store Management. En **Viewport**, **Móvil · 320 px** configura el ancho del área visible del Canvas en 320 píxeles CSS. Ese ancho de prueba permite comprobar que el contenido se reorganice sin perder funcionalidad ni necesitar desplazamiento horizontal. El panel **Accessibility** ejecuta reglas de axe para detectar parte de los problemas de accesibilidad. [WCAG 2.2 · Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [Accesibilidad en Storybook](https://storybook.js.org/docs/writing-tests/accessibility-testing)

Las 38 historias cubren nueve grupos, con paleta y tipografía, botones, campos etiquetados con ayuda y error, enlaces, tarjetas, estados, avisos, diálogos y el logo. El Canvas centra el contenido. Cada grupo empieza por `default`, que muestra sus variantes y estados juntos. Las historias siguientes aíslan cada caso. Las historias de `apps/web/stories/` y el muestrario de desarrollo de Next en `/design-system` importan los mismos componentes de `apps/web/src/shared/ui/`.

## Corroborar un componente

En **Fundamentos → Tema → Tipografía** se revisan los títulos con Lora en el Storefront y DM Sans en Store Management. El selector **Tema** alterna entre ambas áreas.

1. Abrir `default` para comparar las variantes y usar las historias individuales para aislar un estado. Cambiar de tema y repetir con el viewport de 320 píxeles CSS de ancho.
2. Recorrer con Tab y Mayús+Tab. Verificar el cambio de relleno del botón, borde del campo y subrayado del enlace. Probar los controles deshabilitados y comprobar que la ayuda y el error estén asociados al campo.
3. En **Componentes → Diálogo**, revisar **default**, **Formulario controlado** y **Contenido largo**. Abrir con teclado, recorrer con Tab y Mayús+Tab, cerrar con Escape y comprobar el regreso del foco al botón. En el formulario, probar Cancelar y Guardar y comprobar que el clic fuera no cierre el diálogo. La historia de contenido largo permite el clic fuera y muestra el scroll interno. Repetir en ambos temas y a 320 px.
4. Revisar **Accessibility** en los estados que correspondan y registrar los resultados junto con las comprobaciones manuales. Usar datos sintéticos de Caspian al crear historias nuevas.

## Estado de las verificaciones

| Comando | Resultado |
|---|---|
| `corepack.cmd pnpm install --lockfile-only --offline --frozen-lockfile` | Exit 0. El lockfile coincide con las dependencias declaradas. |
| `npm.cmd run lint`, Oxlint sobre `apps/web/.storybook` y `apps/web/stories`, `npm.cmd test` | Exit 0. Cinco pruebas unitarias pasaron. |
| `npm.cmd --prefix apps/web run typecheck` y `npm.cmd --prefix apps/web run build` | Exit 0. Tipos de rutas y build Next reales. |
| `npm.cmd --prefix apps/web run storybook:typecheck` | Exit 0 con las dependencias reales de Storybook. |
| `npm.cmd --prefix apps/web run storybook:build -- --preview-only` | Exit 0. El índice contiene 38 historias en nueve grupos con `default` primero. La compilación incluye las reglas de centrado y foco. |
| `npm.cmd --prefix apps/web run storybook:build` y `npm.cmd --prefix apps/web run storybook` | Exit 1 en el sandbox, que denegó a esbuild la lectura de un directorio padre durante el empaquetado de la interfaz de navegación. Storybook también reportó un permiso insuficiente para escribir sus preferencias globales. |
| `npm.cmd --prefix apps/web run storybook -- --preview-only` | Disponible en localhost. El índice activo devuelve las 38 historias. |

Para revisar una historia si la interfaz de navegación no arranca, usar `--preview-only`, consultar [el índice de historias](http://127.0.0.1:6006/index.json) y abrir `iframe.html?id=<id>&viewMode=story`. Al agregar `&globals=area:management` se selecciona el tema de gestión. Quedan pendientes la verificación de la interfaz de navegación completa y la revisión manual en navegador.

El flujo de creación de componentes está recogido en el [borrador de Skill](skill-proposal/README.md), pendiente de aprobación antes de activarlo.

## Diálogo con Portal

El uso simple mantiene `Dialog` con título, botón de apertura y contenido. Los flujos con formularios o acciones propias componen `DialogRoot`, `DialogTrigger`, `DialogContent` y `DialogClose`. `DialogRoot` acepta `open` y `onOpenChange` cuando el cierre depende del resultado de la operación. `DialogContent` exige título, admite descripción y permite activar `dismissOnOutside` para contenido de consulta. El elemento nativo conserva la semántica modal y se integra con el estado de React para coordinar Escape y la restauración del foco.

El Portal se monta como hermano del contenido principal dentro de `ThemeScope`. Así conserva los tokens del Storefront o Store Management, incluso al previsualizar un tema dentro de otro.
