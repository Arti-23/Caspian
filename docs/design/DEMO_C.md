# DL-10 · Playful Bento

La ruta local `/design-playground/c` prueba si se puede recorrer una composición asimétrica con la misma facilidad que una grilla regular. Se accede desde el hub con el opt-in del laboratorio. Tanto la página como los metadatos aplican la guarda compartida.

## Propuesta

- En escritorio, el panel rosa con el CTA y el retrato de la Bolsa Cuadritos ocupan dos filas. La Cartuchera Rayitas y el Neceser Arcilla comparten la última columna. Las tres fotos abren vistas rápidas. El pespunte en el panel y la cursiva de Lora conectan el conjunto con el trabajo en tela.
- En celular, el título y la acción encabezan el mosaico. El retrato mantiene las dos filas junto a los otros dos productos. Las categorías cambian el ritmo con una foto ancha y dos más chicas. El orden de lectura y de tabulación sigue el orden visual.
- El catálogo asimétrico usa Bento: las tarjetas varían en ancho y proporción de foto, con una columna en móvil. Los destacados conservan la grilla regular. Precios, disponibilidad y tamaños siguen la misma secuencia en cada tarjeta. Se mantienen el logo local, DM Sans, Lora y los colores de Caspian. Las fotos son las sintéticas del laboratorio, incluida la toma de la bolsa al hombro de `b/bolsas.webp`.
- Los mosaicos entran escalonados con intervalos de 55 ms sin bloquear las acciones. Los cambios de foto, cantidad y total tienen respuesta local. El panel compartido conserva entrada y salida, Escape y bloqueo del fondo. Con movimiento reducido se elimina el desplazamiento y queda un fundido de 120 ms para el panel. Se ocultan las barras dentro de C sin eliminar el desplazamiento.

## Recorrido y límites

La categoría, la búsqueda, la disponibilidad y el orden viajan en la URL. Los enlaces al detalle conservan los filtros y la opción explícita. Al volver se recuperan la posición y, cuando sigue disponible, el control con identificador desde el que se abrió el producto. Cambiar la foto no elige tamaño. En productos con tamaños se exige una elección disponible antes de agregar.

El carrito existe en memoria, se puede vaciar y se reinicia al recargar. La lista se desplaza por separado del resumen. La vista previa de WhatsApp muestra texto local sin destino ni envío. No hay conexión a catálogo real, revalidación comercial ni persistencia de pedidos. Las dos fotos por producto ilustran el artículo y su textura, sin pretender representar medidas exactas.

## Evidencia local

- La primera inspección del coordinador en escritorio y a 390 px mostró el mosaico sin desborde horizontal. Se refinó el título a «Llevá lo tuyo.» para diferenciarlo de la propuesta editorial y se añadió «Vista rápida» sobre la foto grande para aclarar la función del signo más. El buscador del catálogo conserva el mismo campo al aplicar una consulta.
- En el servidor local del puerto 3104 se obtuvieron respuestas HTTP 200 con el contenido esperado para inicio, catálogo de cartucheras disponibles ordenadas por mayor precio, búsqueda vacía, Arcilla grande sin stock y producto inexistente.
- Oxlint con los plugins React y Next y advertencias como errores, Next typegen y TypeScript sin emisión finalizaron con código 0. Node con `--test --test-isolation=none` pasó 8/8 pruebas de acceso, fixtures y Demo C. Las tres de C cubren enlaces con filtros y tamaño, validaciones de compra, cantidades por variante, aislamiento, reinicio y vista previa.
- En el navegador a 390 px, el coordinador verificó el título y la leyenda refinados sin desborde, las barras ocultas y el cierre del menú con Escape y retorno del foco al disparador. Con movimiento reducido observó el fundido de 0,12 s. La búsqueda «rayitas» conservó el campo y actualizó la URL. La elección explícita de Grande y dos unidades de $12.900 dio $25.800 en la vista previa de texto.
- El detalle de Bolsa Tomate abrió en y = 0. Atrás devolvió el catálogo a y = 3105. Con tres líneas de carrito a 390 × 470 px, el resumen permaneció visible hasta y = 454 y la lista tenía 198 px visibles de 491 px de contenido.
- La revisión independiente quedó sin bloqueos y el conjunto ampliado pasó 23 pruebas focalizadas. El build suplementario de Next pasó con hilos de trabajo y el verificador TypeScript en proceso. Inicio, catálogo y ficha devolvieron 404 al iniciar el build en modo producción con el opt-in forzado. El movimiento estándar en navegador, el contacto táctil físico y CI quedan pendientes.
