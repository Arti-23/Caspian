# Backlog del sistema de diseño

UI-01 mantiene su ID en el [backlog general](../../backlog/SEED.md) y agrupa UI-01A a UI-01D. La identidad y los ajustes de foco están aprobados. Los checks locales de la aplicación pasaron con el lockfile del workspace.

| ID y prioridad | Dependencias | Alcance y aceptación | Validación y riesgo |
|---|---|---|---|
| UI-01A · Alta | BOOT-02 y aprobación | Contrato CSS y TypeScript, temas de Caspian y gestión y layouts de cada área. Resolver opciones locales de color, logo y fuentes de Caspian sin editar componentes. La web entrega los tokens en el primer HTML. | Pruebas unitarias del resolver con datos completos, parciales, inválidos y de esquema anterior. Verificar el primer HTML en build local. Riesgo de estilos cruzados o parpadeo al hidratar. |
| UI-01B · Alta | UI-01A | Primitivas de interacción y formulario en `shared/ui/`. Muestrario con cambio de relleno del botón, borde del campo y subrayado del enlace al recibir foco visible. Mantener selección, foco y error distinguibles cuando coincidan. Diálogo modal con Portal en el ámbito temático, apertura controlada opcional y restauración de foco. | Revisar con teclado, Escape y formulario en ambos temas. Comprobar colores forzados, ancho de 320 px, zoom, scroll del contenido y contraste. |
| UI-01C · Alta | UI-01A, UI-01B | Recurso web optimizado del logo de Caspian, reglas de ubicación y patrones de composición y foto verificados en el muestrario. | Revisión manual en móvil y escritorio con logo original como referencia. Comprobar dimensión reservada, lectura con fuente de respaldo y encuadre. Riesgo de perder detalle al reducir el logo o recortar media. |
| UI-01D · Alta | UI-01A, UI-01B | Storybook local para revisar los componentes reales de Caspian por tema, tamaño y estado. Canvas centrado y una historia `default` con las variantes al inicio de cada grupo. Catálogo y propuesta de Skill. | Typecheck, compilación de vista previa e índice de 38 historias verificados. Pendientes la interfaz de navegación completa y la revisión manual. [Evidencia](storybook.md) |
| CMS-03 · Extensión propuesta | MEDIA-01, CMS-01 y UI-01 | Dentro de ajustes de tienda, editar colores, tipografía y logo. Previsualizar sin publicar. Mostrar errores de contraste y mantener la versión vigente si falla la publicación. Al publicar, reflejar valores y logo público en el primer render. | Unit tests de pares válidos e inválidos. Revisión manual de un borrador accesible y otro con contraste insuficiente, y comprobación de privacidad de media. Riesgo de sobrescribir la versión publicada o servir media de borrador. |
| QA-01 · Extensión propuesta | CHECKOUT-01 y SEO-01 | Añadir aceptación visual y WCAG a los flujos de tienda y gestión de Caspian. Registrar evidencia a 320 px y en escritorio. | Ejecutar matriz de contraste y revisar teclado, foco, escalado y estados cargando, vacío y error en navegador manual. Registrar hallazgos y flujos cubiertos. |

En cada entrega de código ejecutar `corepack.cmd pnpm lint`, `corepack.cmd pnpm typecheck`, `corepack.cmd pnpm test` y `corepack.cmd pnpm build`. Registrar exit codes y SHA, con revisión independiente y CI para merge. Migraciones, secretos, permisos y cambios de Skills activas requieren el flujo de aprobación de [AUTONOMY](../AUTONOMY.md).

El muestrario de UI-01 usa datos sintéticos. Las pantallas productivas corresponden a los issues de catálogo, producto, gestión, portada y carrito. En este alcance de diseño se propone un tema claro por área.

## Avance local

- **UI-01A.** Los layouts emiten variables al renderizar. `apps/web/src/store-config.ts` admite nombre, colores de fondo, selección y acción, familias del registro y un logo empaquetado. La resolución valida versión, formato y contraste. Los ajustes inválidos conservan el preset completo. El muestrario presenta el Storefront y Store Management de Caspian en sus respectivos ámbitos.
- **UI-01B.** Botón, campo, enlace y diálogo disponibles en `/design-system` en modo desarrollo. El diálogo modal nativo se monta con un Portal de React en el contenedor de `ThemeScope`. La navegación con teclado, Escape, restauración de foco, colores forzados, escalado y reflow requieren revisión manual. [Comprobación del diálogo](storybook.md)
- **UI-01C.** La portada de bootstrap usa el logo local, derivado a JPEG de 640 × 640 px y 58.877 bytes. El PNG original conserva su hash. La build emitió archivos WOFF2 de ambas familias. Queda por revisar la carga y presentación en navegador.

| Comprobación | Resultado |
|---|---|
| `corepack.cmd pnpm install --offline --frozen-lockfile` | Exit 0 con pnpm 11.1.2. |
| `corepack.cmd pnpm lint` y `corepack.cmd pnpm test` | Exit 0 en ambos. Cinco pruebas pasaron. |
| `corepack.cmd pnpm typecheck` y `corepack.cmd pnpm build` | Exit 0 en ambos. Next 16.4.6 generó los tipos de rutas y compiló el producto. El HTML de producción contiene los tokens y el logo de Caspian. La salida de `/design-system` muestra la página de no encontrado. |

Quedan pendientes la revisión manual en navegador, el SHA revisable, la revisión independiente y CI.

## Skills que aportarían valor

| Skill | Cuándo usar | Evidencia que debe producir |
|---|---|---|
| `implement-feature` existente | Cuando UI-01 o una issue de interfaz esté lista y aprobada. Usar el checklist de tokens, accesibilidad y portales como criterio de aceptación. | Diff acotado y resultados de los checks del repositorio. |
| `review-change` existente | En revisión independiente de cambios de primitivas o tokens. Incluir búsqueda de constantes de marca y verificar el aislamiento de tienda y gestión. | Hallazgos por archivo y estado, con pares de contraste y controles afectados. |
| Skill oficial de shadcn/ui, candidata | Si se repiten errores al buscar primitivas, consultar registries o aplicar las convenciones de la CLI. Primero contrastar el procedimiento con la documentación y el setup local. | Comparar una integración con y sin la Skill. Medir pasos, errores de integración y supervivencia del contrato de tokens. [Skills de shadcn/ui](https://ui.shadcn.com/docs/skills) |
| Revisión de temas, candidata local | Si la configuración por tienda genera revisiones recurrentes que la revisión general omite. Disparadores posibles son cambios de preset, roles CSS y publicación de branding. | Validar dos temas, reportar pares que fallan y comprobar el alcance de portales. La matriz determinista de contraste vive en tests. |

Empezar con las Skills existentes. Si una candidata demuestra valor, preparar la propuesta con `create-skill` y pasarla por revisión humana. Comparar dos casos positivos, un ajuste al tema de Caspian y un cambio de diálogo, con un cambio de precios como caso negativo. Medir errores detectados, falsos positivos y tiempo. [Política de Skills](../SKILLS.md)
