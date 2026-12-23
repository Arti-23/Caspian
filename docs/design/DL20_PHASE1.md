# DL-20 · Cierre de la Fase 1 del Design Lab

Las siete direcciones están disponibles en el [hub local](http://127.0.0.1:3104/design-playground). Cada una incluye portada, catálogo, ficha y carrito con datos sintéticos. La vista previa de WhatsApp genera texto para revisar el recorrido de compra simulado. La elección de las direcciones para la Fase 2 queda pendiente de la persona titular.

## Siete direcciones

| Dirección | Fortaleza | Límite observado |
|---|---|---|
| [A · Warm Editorial](DEMO_A.md) | El doble encuadre muestra la textura y la forma de Arcilla. La foto enlaza directamente a su ficha. | La portada dedica su espacio a una sola pieza y da pocas referencias para comparar el surtido al entrar. |
| [B · Lifestyle Storytelling](DEMO_B.md) | La escena de uso da contexto a Cuadritos y el marcador identifica la pieza que se puede abrir. | Las categorías aparecen a lo largo de una secuencia más extensa. Las escenas sintéticas sirven como ilustración. |
| [C · Playful Bento](DEMO_C.md) | El mosaico conserva su jerarquía en móvil y permite abrir la vista rápida desde las fotos. | El signo más de las tarjetas pequeñas se puede interpretar como agregar. Los botones de galería son de 40 × 44 px, frente al objetivo de 44 × 44 px. |
| [D · Artisan Gallery](DEMO_D.md) | Las tres categorías se distinguen en móvil y la galería aclara qué cambia con «Pieza / Textura». | Las alturas variables requieren buscar precios a distintas alturas. Queda por reproducir el posible salto de la grilla al redimensionar y ordenar. |
| [E · Playful Minimal](DEMO_E.md) | Los objetos aislados se reconocen rápido, las flechas llevan a ficha y caben tres accesos de categoría y el comienzo de Favoritos en móvil. | El significado de las muestras depende de los rótulos y la ubicación. Las muestras abren categorías, mientras que las flechas abren fichas. Queda por comprobar el desplazamiento al quitar una línea baja del carrito. |
| [G · Curated Collections](DEMO_G.md) | Las tres familias son visibles en escritorio y móvil. Un enlace por familia abre el catálogo ya filtrado. | Quien busca una pieza concreta debe encontrarla en la lista o en destacados. La muestra solo cubre dos productos por familia. |
| [H · Interactive Boutique](DEMO_H.md) | Las muestras cambian el producto de portada. La vista rápida mantiene alineados foto, nombre, tamaño y disponibilidad. | Los selectores desplazan las categorías hacia abajo en móvil. Quedan por verificar el retorno desde la ficha y el fundido con movimiento reducido. |

El coordinador inspeccionó las siete portadas a 1280 × 720 y 390 × 844. La evidencia visual quedó en el chat de trabajo y no se confirmó un archivo de captura persistente y reutilizable para ninguna propuesta. Las siete tarjetas del hub muestran «Captura no disponible» y enlazan a sus demos navegables. [Comparación visual](DL17_COMPARISON.md#evidencia-y-límites) · [Hub](DL19_HUB.md)

## Matriz ponderada

Se conserva la evaluación de DL-17, realizada antes de las correcciones de DL-18. El total suma las siete notas de 1 a 10 multiplicadas por su peso y se redondea a un decimal. El orden sigue las letras de las demos. La etiqueta «Preferencia inicial» de E identifica el piloto y no modifica su nota. [Rúbrica del plan](MASTER_PLAN.md#evaluation-rubric-110-each-weighted-total-10) · [Comparación de DL-17](DL17_COMPARISON.md#rúbrica)

| Dirección | Navegación y compra 25 % | Identidad 20 % | Producto 15 % | Móvil¹ 15 % | Jerarquía 10 % | Interacción y movimiento¹ 10 % | Consistencia 5 % | Total /10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A · Warm Editorial | 7 | 9 | 8 | 7 | 9 | 7 | 8 | **7,8** |
| B · Lifestyle Storytelling | 8 | 9 | 8 | 7 | 8 | 7 | 8 | **8,0** |
| C · Playful Bento | 8 | 8 | 8 | 8 | 8 | 8 | 8 | **8,0** |
| D · Artisan Gallery | 8 | 9 | 8 | 8 | 8 | 8 | 8 | **8,2** |
| E · Playful Minimal | 7 | 8 | 8 | 9 | 9 | 7 | 8 | **7,9** |
| G · Curated Collections | 9 | 8 | 8 | 9 | 9 | 8 | 9 | **8,6** |
| H · Interactive Boutique | 8 | 8 | 9 | 8 | 8 | 8 | 9 | **8,2** |

¹ Cobertura parcial. La nota móvil considera la portada a 390 px y los recorridos documentados. Interacción considera selección, cambios de estado, teclado y la evidencia disponible de movimiento reducido. El tacto físico y la fluidez de las animaciones con preferencia estándar quedaron fuera de la nota. En H también quedaron fuera el fundido reducido y el regreso desde la ficha.

## Abrir y reiniciar las demos

Desde la raíz del repositorio en PowerShell, con las dependencias instaladas, iniciar el servidor solo si el puerto 3104 aún no tiene una instancia del laboratorio.

```powershell
$env:CASPIAN_DESIGN_PLAYGROUND = '1'
pnpm --filter @caspian/web dev --port 3104
```

El comando de desarrollo de la app escucha en `127.0.0.1`. Abrí el [hub](http://127.0.0.1:3104/design-playground) y elegí una dirección. Para reiniciar navegación, filtros y carrito, usá «Volver al Design Lab» al pie de la demo y abrila de nuevo desde el hub. Para vaciar solo el carrito, usá «Vaciar carrito» en la demo. [Detalles y verificación del reinicio](DL19_HUB.md)

## Validación y estado de integración

| Alcance | Resultado observado |
|---|---|
| Auditorías y comparación | DL-14 pasó 34 pruebas focalizadas y 28 solicitudes HTTP con `200` y `noindex`. DL-15 comprobó estructura y nombres accesibles en 21 respuestas. DL-16 verificó los recursos de movimiento servidos y el comportamiento de foco y Escape en el panel de ejemplo del hub. DL-17 inspeccionó ambas dimensiones de portada para cada demo y ejercitó en H móvil el cambio de escena, el stock y el agregado. |
| Correcciones de DL-18 | Se verificó en navegador el foco de búsqueda en E, la limpieza de filtros en A y E, el foco al quitar y vaciar el carrito en A y B, la tabulación de sus portadas móviles y el feedback de E con movimiento reducido. La revisión independiente del candidato de DL-18 quedó sin hallazgos bloqueantes. En ese punto, el hilo principal completó lint, typecheck, la suite de 82 aprobadas y 4 omitidas y el build normal de 13 páginas estáticas. |
| Hub de DL-19 | Revisión independiente completada. El hub y las siete demos devolvieron `200` con `noindex, nofollow` y el hub devolvió `404` con un host reenviado ajeno a loopback. El coordinador comprobó siete enlaces y siete placeholders, tabulación A, B, C, D, E, G y H y reinicio de E a la ruta base con cero productos. A 390, 768 y 1280 px observó una, dos y tres columnas respectivamente, con siete enlaces y sin desborde horizontal. Pasaron lint, typecheck y 29 pruebas focalizadas del hilo principal. En la sesión de implementación, la suite estándar y el proceso de tipos del build devolvieron `spawn EPERM`. |
| Candidato final con el hub | El hilo principal ejecutó los binarios subyacentes sobre el código actual tras DL-19. Oxlint con los flags del proyecto, `next typegen` y `tsc --noEmit --incremental false` terminaron con código 0. `node --test tests/*.test.mjs` terminó con código 0, 82 aprobadas y 4 omitidas. El build normal de Next con Turbopack terminó con código 0 y generó 13 páginas estáticas. |
| GitHub | La rama `experiment/storefront-design-lab` estaba en `6743329` en GitHub. El HEAD local `d564ce2` tenía dos commits adicionales y trabajo sin commit. Las consultas por rama devolvieron cero ejecuciones de CI y cero PR en todos los estados. Los issues #57 a #61 siguen abiertos con evidencia de aceptación local. Integración y CI del candidato local siguen pendientes. [Evidencia de cierre en #61](https://github.com/Arti-23/Caspian/issues/61#issuecomment-7871309412) |

La revisión independiente de DL-20 verificó las siete filas y sus puntajes, el acceso al hub y la coherencia del informe con los checks finales y el estado remoto. Cerró sin hallazgos.

[Auditoría funcional](DL14_FUNCTIONAL.md) · [Accesibilidad](DL15_ACCESSIBILITY.md) · [Movimiento](DL16_MOTION.md) · [Comparación](DL17_COMPARISON.md) · [Correcciones](DL18_FIXES.md) · [Hub](DL19_HUB.md)

Quedan pendientes el tacto en dispositivos físicos, la fluidez con movimiento estándar, el contraste sobre fotos, el reflow y zoom más allá de los casos medidos, los fallos de carga de imágenes y los casos de foco y desplazamiento detallados en DL-18. La fase trabajó con datos sintéticos y sin pruebas de compradores, medición de conversión ni envío a WhatsApp. [Auditorías](DL15_ACCESSIBILITY.md#hallazgos) · [Casos pendientes de DL-18](DL18_FIXES.md#hallazgos-pendientes)

## Selección de la persona titular

El checkpoint queda abierto. La persona titular debe elegir aproximadamente tres direcciones por letra y autorizar expresamente el inicio de la Fase 2. Esa autorización precede la creación de issues y cualquier implementación de esa fase. [Fases y autorización](MASTER_PLAN.md#phases-and-authorization)
