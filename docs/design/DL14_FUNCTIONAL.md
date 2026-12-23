# DL-14 · Auditoría funcional

Revisión independiente de A, B, C, D, E, G y H. Pasaron 34 pruebas focalizadas y 28 solicitudes HTTP con 200 y `noindex`. Por demo se comprobó portada, búsqueda de RAYÍTAS bajo Cartucheras, Arcilla Grande agotado a $18.500 y búsqueda vacía. Los 16 WebP respondieron con 200 e `image/webp`. Un host reenviado ajeno a loopback recibió 404. La revisión de código confirmó guarda de página y metadatos, carrito en memoria por instancia y texto de WhatsApp sin destino.

| Demo | Evidencia de navegador disponible en el informe de la demo | Hallazgo de código |
|---|---|---|
| A | Stock, búsqueda, foto, talla, carrito y retorno a 970 px. | F14-02 y F14-03. |
| B | Búsqueda y limpieza, talla, pie del carrito y retorno a 1201 px. | F14-03. |
| C | Búsqueda, talla, vista previa y retorno a 3105 px. | Sin hallazgos en el flujo revisado. |
| D | Textura, talla, vista previa y retorno a 1220 px con foco. | Sin hallazgos en el flujo revisado. |
| E | Búsqueda, filtro, galería, carrito y retorno. | F14-01 y F14-02. |
| G | Catálogo prefiltrado, limpieza de filtros, talla, carrito y retorno a 1162 px con foco. | Sin hallazgos en el flujo revisado. |
| H | Escritorio. Foco en vista rápida, talla obligatoria, opción en URL, $9.800 con ahorro de $1.700, texto sin envío y carrito vacío. | F14-04. Render móvil y retorno quedan sin verificación en navegador. |

## Hallazgos reproducibles por inspección de código

- **F14-01 · Media · E.** Al cambiar la búsqueda con Enter, React reemplaza el campo por `key={filters.query}` y la navegación conserva desplazamiento sin transferir foco. Mantener el campo montado y sincronizar con la URL. `e/catalog.tsx`, `e/navigation.tsx`.
- **F14-02 · Media · A y E.** Al quitar un filtro con Enter, el enlace desaparece y la navegación omite la transferencia de foco. Enfocar un control persistente conservando la posición. `a/catalog.tsx`, `a/navigation.tsx`, `e/catalog.tsx`, `e/navigation.tsx`.
- **F14-03 · Media · A y B.** Quitar una línea o vaciar desmonta el control activo sin transferencia explícita de foco. Enfocar el título o un control persistente. `a/cart.tsx`, `b/basket.tsx`.
- **F14-04 · Baja · H.** Al quitar filtros en una ventana baja, la acción dirige el foco a `main` y vuelve arriba. La acción es operable y el salto queda por observar en móvil. `h/catalog.tsx`, `h/navigation.tsx`.

Esta auditoría usó pruebas, HTTP, código y registros de navegador anteriores. No ejecutó interacciones nuevas en navegador. Sin hallazgos críticos de compra, aislamiento o envío.
