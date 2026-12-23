# DL-11 · Artisan Gallery

La Demo D está en `/design-playground/d` y se abre desde el hub local. La página y sus metadatos usan la guarda de acceso del laboratorio. La propuesta explora cómo mostrar la textura de las telas sin perder la posibilidad de comparar productos.

## Composición y compra

- Dos fotos de uso y dos recortes de tela enmarcan el título y la acción principal. El collage de escritorio se reúne arriba del título en celular. Las categorías funcionan como muestras de tela que abren el catálogo filtrado. Se conservaron la marca, la paleta, Lora, DM Sans y las fotos locales compartidas, incluidas `b/bolsas.webp` y `b/neceseres.webp`.
- El catálogo asimétrico usa Masonry e intercala tres proporciones de foto. Los destacados conservan la grilla por filas. Cada tarjeta ocupa el primer hueco disponible con espacio suficiente. El recorrido visual por altura de inicio, el DOM y el teclado siguen el mismo orden. Los controles de cada ficha mantienen la misma secuencia. El selector Pieza / Textura cambia la foto sin elegir una variante. Cuando hay varios tamaños hace falta seleccionar uno disponible para agregar.
- El catálogo guarda categoría, búsqueda, disponibilidad y orden en la URL. El detalle conserva el contexto de origen y la variante elegida. La posición y el identificador del control de origen se guardan en memoria por URL. Al quitar un filtro el foco pasa al buscador.
- Al filtrar u ordenar, los productos que siguen en pantalla conservan su estado y pasan a la nueva posición en 200 ms. Las secciones se revelan con el desplazamiento cuando el navegador admite esa animación. Con movimiento reducido se omite el desplazamiento y el panel usa un fundido de 120 ms. Las barras se ocultan sólo en la demo y sus paneles.
- El carrito usa el panel nativo y las reglas compartidas de líneas, ahorros y total. La lista se desplaza por separado del resumen. Se puede vaciar o reiniciar recargando la página. La vista previa de WhatsApp sólo genera texto local.

## Evidencia local

- El coordinador inspeccionó la portada en escritorio y a 390 px sin desborde horizontal. En el catálogo a 1280 px detectó que se cortaba la última letra del texto de ayuda del buscador. Se cambió a «Buscar productos» y se amplió el formulario a 22 rem conservando la etiqueta accesible. La segunda revisión confirmó el texto y 352 px de ancho.
- En navegador verificó barras ocultas, apertura del menú con Enter, cierre con Escape y retorno del foco al disparador. Con movimiento reducido observó el fundido de 0,12 s. La búsqueda «rayitas» mantuvo el foco y actualizó la URL. Tras alternar la textura y elegir Grande, dos unidades dieron $25.800 en la vista previa.
- La ficha de Bolsa Tomate se abrió en y = 0 y Atrás recuperó el catálogo en y = 1220 con foco en el enlace del producto. A 390 × 470 px el pie del carrito llegó a y = 470 y la lista mostró 217 px de 494 px desplazables.
- El servidor local del puerto 3104 devolvió HTTP 200 con el contenido esperado en portada, catálogo de neceseres disponibles por precio ascendente, búsqueda sin resultados, Arcilla grande sin stock y producto inexistente.
- Oxlint con plugins React y Next y advertencias como errores, Next typegen y TypeScript sin emisión finalizaron con código 0. Node con `--test --test-isolation=none` pasó 8/8 pruebas de acceso, fixtures y Demo D. Las tres pruebas de D cubren enlaces con contexto, selección y cantidades válidas, líneas por tamaño, aislamiento, reinicio y vista previa.
- La revisión independiente quedó sin bloqueos. El conjunto ampliado pasó 26 pruebas focalizadas y el build suplementario de Next pasó con hilos de trabajo y el verificador TypeScript en proceso. Portada, catálogo y ficha devolvieron 404 con el opt-in forzado en modo producción.

## Límites

Prototipo de fase 1 con seis productos sintéticos. Las fotos muestran pieza y textura y no representan medidas distintas de cada tamaño. Las tarjetas se vuelven a medir al cambiar de ancho o de contenido. Se comprobó la grilla de tres columnas en escritorio y de dos a 390 px, sin solapamientos ni desborde. La tienda comercial, la persistencia de pedidos y el envío a WhatsApp quedan fuera del recorrido. Quedan pendientes la prueba táctil física, el movimiento estándar en navegador y CI.
