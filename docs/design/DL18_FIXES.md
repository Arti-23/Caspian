# DL-18 · Correcciones de los recorridos de compra

| Hallazgo | Cambio | Evidencia en el navegador local |
|---|---|---|
| F14-01 · Búsqueda en E | El campo se mantiene montado y sincroniza su valor con la consulta de la URL. | Enter para «rayitas» mostró un producto y conservó el foco en el campo. Antes del cambio, el foco quedaba en `BODY` cuando llegaban los resultados. |
| F14-02 · Filtros en A y E | Al quitar un filtro, el foco pasa al selector persistente «Ordenar productos» sin pedir desplazamiento al navegador. | Enter sobre «Quitar filtro Cartucheras» devolvió seis productos y dejó el foco en el selector en ambas demos. Quitar «rayitas» en E también limpió el campo. |
| F14-03 y F16-04 · Carritos A y B | Quitar una línea o vaciar mueve el foco al título del panel antes de actualizar el contenido. | A 390 × 470, quitar la única línea y vaciar en un intento separado enfocaron «Tu carrito» y mostraron el estado vacío en ambas demos. |
| F15-01 · Portadas A y B | A ubica el CTA antes de la foto enlazada en móvil. B conserva su foto primero en móvil y el CTA primero en escritorio, con solo el enlace de producto del tamaño activo disponible para tabular. | A 390 × 844, Tab y Mayús+Tab recorrieron «Ver catálogo» y «Neceser Arcilla» en A, y «Bolsa Cuadritos» y «Ver catálogo» en B. A 1280 × 720, Tab en B pasó del CTA a la bolsa. |
| F16-01 · Movimiento reducido en E | Los cambios de escala y desplazamiento interactivos se aplican con preferencia de movimiento estándar. | Con reducción activa, las fotos muestreadas conservaron sus anchos y `transform: none`. Al pasar el puntero sobre el CTA, el fondo cambió de color y el botón y la flecha mantuvieron `transform: none`. |

Las pruebas del navegador integrado usaron el servidor existente en `127.0.0.1:3104`. Quedan sin medir la diferencia exacta de scroll al quitar filtros, el foco con varias líneas de carrito, la geometría durante la pulsación, el movimiento estándar y el tacto físico.

## Validaciones del candidato

- El hilo principal ejecutó Oxlint con los flags del proyecto y terminó con código 0.
- `node --test tests/*.test.mjs` terminó con código 0, con 82 pruebas aprobadas y cuatro omitidas.
- `next typegen` y `tsc --noEmit --incremental false` terminaron con código 0.
- El build normal de Next con Turbopack terminó con código 0 y generó 13 páginas estáticas.
- El wrapper por pnpm falló en la sesión de implementación y su reintento quedó pendiente de aprobación. Se canceló esa espera con los controles nativos tras verificar los ejecutables subyacentes en el hilo principal.
- Revisión independiente de los diez archivos por `quality_reviewer`, `gpt-6.2-sol` / medium, sin hallazgos bloqueantes. Si se reenvía en A o E la misma búsqueda activa con espacios en los extremos, el campo conserva esos espacios. La URL normalizada, los resultados y el foco se mantienen.

## Hallazgos pendientes

- Reproducir antes de modificar los riesgos de reordenamiento en D (F16-02), desplazamiento al quitar líneas en E (F16-04), limpieza de filtros en H (F14-04) y navegación seguida en G y H (F16-05).
- Los tamaños secundarios y el enlace de salto (F15-02 y F15-03), y la duplicación de CSS de fundido reducido (F16-03) son hallazgos de menor prioridad. Los informes de auditoría conservan sus ubicaciones y pasos de validación.

Ver [auditoría funcional](DL14_FUNCTIONAL.md), [accesibilidad](DL15_ACCESSIBILITY.md), [movimiento](DL16_MOTION.md) y [comparación](DL17_COMPARISON.md).
