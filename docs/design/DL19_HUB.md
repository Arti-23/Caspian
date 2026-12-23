# DL-19 · Hub de comparación

El [hub local](http://127.0.0.1:3104/design-playground) enlaza A, B, C, D, E, G y H en el orden de la comparación. E lleva la etiqueta «Preferencia inicial». La [rúbrica de DL-17](DL17_COMPARISON.md) conserva sus puntajes. Las siete propuestas muestran «Captura no disponible» porque no se encontró un archivo de captura persistente y verificable. La demo navegable está disponible desde el nombre de cada propuesta.

Para volver a la portada con un carrito de prueba vacío, usar «Volver al Design Lab» al pie de una demo y abrirla de nuevo desde el hub. Los enlaces del hub apuntan a las rutas base sin parámetros y cargan una nueva instancia del prototipo. Para vaciar solo el carrito, usar «Vaciar carrito» dentro de esa demo.

## Evidencia de implementación

- HTTP local en el servidor de desarrollo existente (puerto 3104). El hub y las siete demos devolvieron 200 con `noindex, nofollow`. El HTML del hub incluyó los siete enlaces, siete placeholders y una etiqueta de preferencia. Las siete páginas incluyeron un enlace de vuelta al hub. El hub devolvió 404 ante `x-forwarded-host: example.com`.
- Oxlint con los argumentos del proyecto, `next typegen` y `tsc --noEmit --incremental false` terminaron con código 0. Las 26 pruebas del Design Playground pasaron con `node --test --test-isolation=none tests/design-playground.test.mjs tests/playground-*.test.mjs`, incluida la cobertura de aislamiento del carrito y las condiciones del guard.
- El hilo principal verificó en el navegador integrado las siete etiquetas de enlace, los siete placeholders y la marca de E. Siete pulsaciones de Tab enfocaron A, B, C, D, E, G y H en ese orden. En E, filtró por Bolsas y agregó Bolsa Cuadritos. Tras cerrar el carrito con Escape, volver al hub y reabrir E, observó la portada con el título «Color para todos los días», la URL base `/design-playground/e` y el control «Abrir carrito, 0 productos».
- La suite estándar devolvió `spawn EPERM` al crear procesos. `next build` compiló con Turbopack y devolvió `spawn EPERM` al iniciar la comprobación de tipos del build en el contexto de implementación.
- La revisión independiente no encontró hallazgos de código. El coordinador verificó una, dos y tres columnas a 390, 768 y 1280 px, con siete enlaces y sin desborde horizontal en los tres tamaños.
- Después de incorporar el hub, el hilo principal ejecutó los checks finales con código 0. Pasaron Oxlint, Next typegen, TypeScript, la suite Node completa (82 aprobadas y cuatro omitidas) y el build normal de Next (13 páginas estáticas).
