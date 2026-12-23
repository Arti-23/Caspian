# DL-15 · Responsive y accesibilidad

La auditoría de solo lectura pasó 34 pruebas focalizadas. En 21 respuestas HTTP de portada, catálogo filtrado y ficha se observó 200, `noindex`, un `main`, un `h1` y búsqueda con nombre accesible. Es evidencia de estructura. Los datos de navegador provienen de cada informe de demo.

| Demo | Evidencia de navegador registrada | Observación |
|---|---|---|
| A | Escritorio y 390 px sin desborde, menú y búsqueda con teclado. | F15-01, F14-02 y F14-03. |
| B | Escritorio y 390 px, Escape, foco al limpiar y carrito a 390 × 470. | F15-01 y F14-03. |
| C | Escritorio y 390 px, búsqueda y menú con teclado, retorno y pie visible a 390 × 470. | F15-02. |
| D | Escritorio y 390 px, retorno al enlace con foco y pie a 390 × 470. | Orden DOM por fila en código. |
| E | 375, 390, 768, 1024 y 1440 px sin desborde, foco y objetivos de 44 × 44 px. Contraste muestreado de 13,30:1, 11,61:1, 5,61:1 y 6,80:1. | F14-01 y F14-02. |
| G | 390 px sin desborde, tres leyendas visibles a 1280 × 720, teclado y pie a 390 × 470. | Foto y leyenda forman un único enlace. |
| H | Escritorio, ancho sin registrar. Vista rápida, foco inicial y carrito. | F14-04. Render móvil, retorno y scroll sin verificación en navegador. |

## Hallazgos

- **F15-01 · Media · A y B.** A 390 px, Tab llega al CTA que está debajo de la foto y después vuelve hacia arriba al enlace de producto. El orden visual móvil difiere del DOM por `column-reverse` en A y la posición de `.spot` en B. Alinear el orden sin `tabIndex` positivo. `a/editorial-store.tsx`, `a/editorial.module.css`, `b/lifestyle-store.tsx`, `b/lifestyle.module.css`.
- **F15-02 · Baja · A y C.** Etiquetas de filtro de 40 px y botones de cantidad de 42 px en A. Botones de galería de 40 × 44 px en C. Medidas CSS para comparar con el objetivo interno de 44 × 44 px.
- **F15-03 · Baja · Todas.** No se encontró un enlace de salto accesible en la primera tabulación directa. Las siete tienen `main` y foco programático en transiciones internas.
- Se mantienen los hallazgos F14-01 a F14-04 en [la auditoría funcional](DL14_FUNCTIONAL.md).

El contraste aproximado de 8,46:1 para el enlace sobre la foto en B es un cálculo conservador sobre blanco. El texto superpuesto a fotos en A y B y el indicador de foco sobre fondos variables requieren medición renderizada. Quedan pendientes los demás anchos, el reflow a 320 px, zoom de texto al 200 %, colores forzados y tacto físico.
