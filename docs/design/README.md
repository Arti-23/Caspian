# Identidad visual y sistema de temas

**Identidad aprobada.** UI-01 implementa la paleta de gestión y el tratamiento de foco acordados. Ver las muestras estáticas en el [tablero visual](tablero.html) y el estado de implementación en el [backlog](backlog.md).

## Dirección visual

El [logo original](../../assets/brand/caspian/logo.png) reúne caligrafía rosa empolvada, flores rosadas, marfil y bronce de la máquina de coser. La propuesta traduce esa paleta a superficies crema, lino y pétalo. El rosa profundo da contraste a las acciones. La caligrafía queda en el logo. La combinación de títulos editoriales y texto sans serif mantiene la tienda contemporánea.

El logo completo funciona sobre blanco, con aire alrededor y sin recortar la ilustración. En espacios compactos, como el encabezado móvil, usar el nombre de tienda en texto hasta contar con una variante compacta aprobada. El original mide 1254 × 1254 px y pesa 1.82 MB. En la implementación, servir una derivación optimizada con dimensiones declaradas. Para el nombre accesible, usar el nombre configurado cuando la imagen identifica la tienda y alt vacío cuando el mismo nombre aparece inmediatamente al lado.

### Paleta y tokens semánticos

La paleta del Storefront interpreta los tonos del logo. El bronce `#B39A79` sirve como acento gráfico. En controles, texto y estados se usan los roles de la tabla.

| Token CSS | Storefront Caspian | Store Management | Uso |
|---|---|---|---|
| `--background` | `#FCF8F4` | `#F8F7F4` | Fondo general |
| `--foreground` | `#352924` | `#17212D` | Texto principal |
| `--card`, `--popover` | `#FFFFFF` | `#FFFFFF` | Tarjetas y superficies flotantes |
| `--card-foreground`, `--popover-foreground` | `#352924` | `#17212D` | Texto de esas superficies |
| `--muted` | `#F1E5D9` | `#F1ECE5` | Superficie neutra para contenido secundario |
| `--muted-foreground` | `#66534C` | `#475569` | Texto secundario y ayuda |
| `--selection`, `--accent` | `#F9E5E3` | `#EBE2D5` | Fondo de selección. `--accent` es el alias que usa shadcn/ui. |
| `--accent-foreground` | `#352924` | `#17212D` | Texto sobre selección |
| `--accent-decorative` | `#CB797A` | `#B8795E` | Rosa hilo o terracota para trazos decorativos |
| `--accent-subtle` / `--accent-subtle-foreground` | `#F9E5E3` / `#884850` | `#F2E1D7` / `#754531` | Fondo y texto de un destacado contextual |
| `--primary` | `#884850` | `#244C62` | Acción principal |
| `--primary-hover` | `#713C43` | `#193B50` | Acción principal bajo puntero |
| `--primary-active` | `#60323A` | `#142F40` | Acción principal presionada |
| `--primary-foreground` | `#FFFFFF` | `#FFFFFF` | Texto sobre acción principal en los tres estados |
| `--secondary`, `--secondary-foreground` | Alias de `muted` y `foreground` | Alias de `muted` y `foreground` | Acción secundaria con borde de control |
| `--link` | `#884850` | `#244C62` | Enlaces de contenido subrayados |
| `--border` | `#DDCBC1` | `#D7CFC4` | Separadores decorativos |
| `--input` | `#987D70` | `#786C61` | Contorno de campos y controles |
| Foco del botón principal | Pétalo con texto rosa profundo | Beige de selección con texto azul petróleo | Usa `--selection` y `--primary` del tema |
| Foco de campo | `#352924` | `#17212D` | Oscurece el borde existente con `--foreground` |

Store Management usa una base cálida con superficies blancas. El azul petróleo identifica las acciones principales. El beige marca la selección, junto a una señal visible como un check o un marcador de navegación y su estado accesible. El terracota aporta detalle gráfico y su variante suave destaca contexto. El terracota puro queda reservado a usos decorativos porque alcanza 2,76:1 sobre el beige de selección. Los mensajes semánticos usan los pares de estado. El nombre de la tienda puede aparecer como contexto con la tipografía y los colores del panel.

| Rol compartido | Fondo suave | Texto e icono | Contraste |
|---|---|---|---:|
| `--success` / `--success-foreground` | `#E8F4EA` | `#215C43` | 6,93:1 |
| `--warning` / `--warning-foreground` | `#FFF1D6` | `#754814` | 6,98:1 |
| `--danger` / `--danger-foreground` | `#FBEAEC` | `#9B3138` | 6,26:1 |
| `--info` / `--info-foreground` | `#E9F2FA` | `#275476` | 7,09:1 |

`--destructive` toma el valor de `--danger-foreground` y `--destructive-foreground` usa blanco para acciones destructivas sólidas. Las acciones irreversibles llevan etiqueta explícita y confirmación. Un estado de publicación, disponibilidad o error siempre tiene texto visible.

### Tipografía

| Rol | Storefront | Store Management | Escala móvil inicial |
|---|---|---|---|
| `--font-display` | Lora 400 | DM Sans 600/700 | Tienda 36/40 y 28/34. Gestión 24/32 y 20/28. |
| `--font-body` | DM Sans 400/500/600/700 | DM Sans 400/500/600/700 | Cuerpo 16/24. Controles 16/24. Texto auxiliar 14/20. |

Las medidas de tamaño/interlínea están en px como referencia a 16 px de raíz. Implementar en rem. En escritorio, subir el título principal de la tienda a 48/52 cuando haya espacio. Usar DM Sans para precios, talles y etiquetas. Aplicar cifras tabulares en importes alineados en gestión. Dejar Georgia y `system-ui` como alternativas de carga. Incluir familias y licencias dentro de la build con un registro de opciones tipográficas. Verificar acentos, ñ, signos de apertura y texto largo. [Lora](https://fonts.google.com/specimen/Lora) · [DM Sans](https://fonts.google.com/specimen/DM+Sans)

### Espaciado, radios y elevación

| Familia | Escala propuesta | Uso |
|---|---|---|
| Espaciado | 4, 8, 12, 16, 24, 32, 48, 64 px | Base de 4 px. Margen lateral de 16 en móvil y 24–32 en pantallas amplias. Separación de secciones de tienda de 32–48 en móvil y hasta 64 en escritorio. Gestión usa 16–24 entre secciones. |
| `--radius-control` | Tienda 12 px. Gestión 8 px. | Botones y campos |
| `--radius-card` | Tienda 16 px. Gestión 12 px. | Tarjetas y marco fotográfico |
| `--radius-overlay` | Tienda 20 px. Gestión 16 px. | Diálogos y paneles |
| `--radius-pill` | 9999 px | Chips y etiquetas breves |
| `--shadow-raised` | Tienda `0 2px 6px rgb(53 41 36 / 8%)`. Gestión `0 1px 3px rgb(23 33 45 / 10%)`. | Superficie que necesita elevarse |
| `--shadow-overlay` | Tienda `0 12px 32px rgb(53 41 36 / 16%)`. Gestión `0 8px 24px rgb(23 33 45 / 18%)`. | Menús y diálogos |

Tarjetas de catálogo planas por defecto. Conservar el foco al agrupar controles y desactivar movimiento decorativo con `prefers-reduced-motion`.

## UI motion and interaction

El movimiento ayuda a entender qué cambió y cómo se relacionan los elementos en pantalla. Usá transiciones sutiles que indiquen de dónde aparece una superficie, qué control se activó o qué estado cambió. El foco, la selección, los mensajes de estado y el inicio de una acción deben responder de inmediato.

- Reutilizá los tokens de duración y curvas de aceleración compartidos. Los cambios de estado de controles son breves y los paneles usan el tiempo necesario para comunicar su desplazamiento. Si falta un token, definilo junto a los estilos compartidos con un propósito reutilizable.
- En paneles, diálogos, popovers y menús, coordiná la entrada y la salida del contenido y del fondo. En secciones expandibles, galerías y selectores, mantené clara la relación entre el control, la selección y el contenido.
- Preferí transiciones CSS de propiedades concretas, como `opacity`, `transform` y colores. Conservá las dimensiones cuando cambia una imagen o aparece un estado de carga. Reutilizá las primitivas y las utilidades existentes antes de sumar infraestructura.
- Con `prefers-reduced-motion`, eliminá el desplazamiento y el movimiento repetitivo prescindible. Conservá señales como el foco, el texto de estado, la selección y los mensajes de error.
- Verificá apertura, cierre, carga, selección y confirmación o error según el componente. Revisá teclado, foco, interacción rápida o interrumpida y reducción de movimiento. La animación debe permitir actuar y navegar durante la transición.

## Arquitectura propuesta

1. **Contrato y presets.** `apps/web/src/shared/theme/` define roles tipados, registro de fuentes, presets y resolución. Caspian vive como un preset con marca, logo y valores iniciales propios. Gestión tiene un preset funcional fijo. El layout raíz conserva idioma y estructura del documento. Catálogo, precios, variantes y carrito desconocen qué preset se resolvió.
2. **Alcance por layout.** `(storefront)/layout.tsx` resuelve la configuración publicada en servidor y emite las variables sobre su raíz en el primer HTML. `(management)/layout.tsx` crea su propio ámbito. El layout establece el color de fondo de cada área y alcanza toda la altura visible. Dialog, Sheet y Popover montan sus portales en un contenedor del ámbito correspondiente. Una previsualización aislada con sus propios portales usa el tema de tienda dentro de gestión.
3. **Consumo.** Las variables se exponen como utilidades Tailwind mediante `@theme inline`, siguiendo los nombres de shadcn/ui, por ejemplo `bg-background` y `text-muted-foreground`. Adaptar el estilo de foco de las primitivas al indicador definido aquí. Si una primitiva necesita otro rol, se agrega al contrato y se documenta su pareja de contraste. Clases por color de marca, hex y valores arbitrarios de marca se concentran en los presets. [Variables de Tailwind](https://tailwindcss.com/docs/theme) · [Theming de shadcn/ui](https://ui.shadcn.com/docs/theming)
4. **Configuración por instalación.** La tienda usa una sola configuración de marca publicada por instalación. En gestión se edita el nombre y se carga el logo desde el dispositivo. La persona titular define los colores y las familias tipográficas en la configuración de marca de la instalación. La vista previa de gestión aplica ese tema. El esquema tiene versión y claves permitidas. Estados semánticos y estilo de gestión quedan bajo control del sistema. La lectura valida el contraste de texto, acciones, bordes y foco y usa el preset válido cuando la configuración es incompatible.
5. **Recursos.** Referenciar un recurso empaquetado o el identificador de un logo publicado de Storage. Resolver la URL desde el servidor usando el origen aprobado, dimensiones y texto alternativo. Emitir sólo tokens admitidos y el logo público. Los componentes de negocio reciben datos del dominio y las primitivas se encargan de la presentación.

## Accesibilidad y verificación

Objetivo WCAG 2.2 AA. Para texto normal, exigir al menos 4,5:1, y para texto grande según WCAG, 3:1. Los límites necesarios de controles, iconos informativos y estados visuales se comprueban contra sus colores adyacentes con un mínimo de 3:1. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

| Pareja evaluada | Mínimo tienda | Mínimo gestión |
|---|---:|---:|
| Texto principal sobre fondo, tarjeta, muted, selección y accent-subtle | 11,35:1 | 12,67:1 |
| Texto secundario sobre esas superficies | 5,83:1 | 5,91:1 |
| Enlace y límite de botón principal sobre esas superficies | 5,49:1 | 7,16:1 |
| Texto de botón principal en reposo, hover y active | 6,80:1 | 9,19:1 |
| Borde necesario de control sobre esas superficies | 3,08:1 | 3,98:1 |
| Texto del botón principal enfocado sobre su relleno | 5,61:1 | 7,16:1 |
| Borde de campo enfocado frente a su borde en reposo | 3,68:1 | 3,19:1 |
| Texto del destacado contextual sobre accent-subtle | 5,61:1 | 6,23:1 |

Cálculo sobre los hex sRGB opacos de la propuesta. Comprobar contraste efectivo después de componer cualquier transparencia.

Para `:focus-visible`, cambiar el relleno y el texto del botón, oscurecer el borde de los campos sin cambiar su grosor y engrosar el subrayado de los enlaces. Los campos de texto también pueden mostrar foco al recibir un clic. Mantener la señal sin desplazar contenido y usar el indicador del sistema en modo de colores forzados. Distinguir el foco de la selección, el error y el hover cuando coincidan. [Foco visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)

Verificar orden de tabulación, restauración de foco, Escape, etiquetas y asociación de errores, anuncios de cambios, zoom de texto al 200 %, reflow a 320 px y que los elementos fijos no tapen el foco. Objetivo de diseño de 44 × 44 px para controles táctiles. [Contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Contraste no textual](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [Tamaño mínimo de objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

Los cálculos sólo cubren los pares especificados. La conformidad de componentes y pantallas se valida en las issues de implementación.

## Componentes base

| Componente | Entrega inicial y comprobación |
|---|---|
| Button, IconButton y enlace | Variantes principal, secundaria, discreta y destructiva cuando corresponda. Nombre accesible, foco, estado ocupado y área táctil. |
| Field, Input, Textarea y Native Select | Label persistente, ayuda, error asociado y valores largos. Checkbox y Radio Group al aparecer el primer uso. |
| Card, Badge, Alert y Skeleton | Espaciado y jerarquía compartidos. Estado visible en texto. Skeleton de dimensiones estables y anuncio de carga cuando corresponda. |
| Dialog, Sheet y Popover | Portales temáticos, cierre por teclado, gestión y restauración de foco. Incorporar al primer flujo que los requiera. |
| Container, Section y ProductMedia | Primitivas propias para anchos, ritmo y marco de fotos. Tamaño reservado, alt descriptivo y recorte controlado. |
| ProductCard, filtros y filas de gestión | Se implementan en sus issues de producto sobre las mismas primitivas. Formato ARS, disponibilidad y variantes se resuelven en sus módulos. |

## Referencias visuales y criterio fotográfico

- **Caspian Deco.** El logo ancla rosa, marfil y tonos de costura. El tablero muestra las dos superficies, muestras de contraste y la jerarquía tipográfica con fuentes de respaldo para lectura offline. [Tablero visual](tablero.html)

Para Caspian, usar luz difusa y balance de blancos neutro. En catálogo, foto principal 4:5 sobre fondo claro con margen uniforme. En detalle, mostrar costura, cierre, interior y escala de uso. Conservar el color del tejido. Poner nombres y precios debajo de las fotos sobre superficie sólida. Reservar espacio para las imágenes y permitir ver el producto completo en detalle.

## Cómo revisar

Usar [Storybook](storybook.md) para revisar componentes, variantes y accesibilidad con los dos temas. Con la app en modo desarrollo, `/design-system` permite recorrer varios componentes juntos con Tab y Mayús+Tab. El [backlog de diseño](backlog.md) enumera las comprobaciones pendientes.
