# DL-12 · Curated Collections

La [Demo G](http://127.0.0.1:3104/design-playground/g) explora si las colecciones facilitan el descubrimiento. Se accede desde el hub del laboratorio en desarrollo local con `CASPIAN_DESIGN_PLAYGROUND=1`. Página y metadatos usan la guarda compartida.

## Composición y recorrido

La portada presenta el acceso al catálogo completo junto al título. Debajo, tres escenas muestran las cartucheras en el escritorio, las bolsas en la calle y los neceseres frente al espejo. Cada panel reúne la foto, el nombre de la colección, las muestras de tela y la cantidad de modelos en un único enlace al catálogo filtrado. El panel central invierte la posición de la leyenda. En el catálogo asimétrico, la grilla Masonry agrupa fotos con proporciones distintas según la categoría y conserva el orden de los resultados. En celular se alternan fotos y leyendas de lado, manteniendo el orden de lectura. Los destacados siguen a las colecciones.

La cabecera y el catálogo permiten cambiar de colección directamente. La búsqueda, la disponibilidad y el orden viajan en la URL hasta la ficha. El historial permite recuperar la posición y el foco del producto. Las miniaturas cambian la foto sin seleccionar un tamaño. La elección de tamaño actualiza la disponibilidad y el precio y vuelve a la toma principal. La vista rápida y la ficha comparten controles con la grilla.

Las fotos de portada son las escenas sintéticas locales de B. Las muestras y las fichas usan la galería de cada producto. Las imágenes ilustran el artículo y la textura de la tela, con las mismas tomas para los distintos tamaños. El tema Caspian aporta logo, paleta, DM Sans y Lora. La animación de entrada de los paneles de colección es escalonada. El diálogo nativo del laboratorio conserva la entrada y salida lateral y, con movimiento reducido, usa un fundido sin desplazamiento. Las barras se ocultan en esta demo y se conserva el desplazamiento.

## Evidencia local

- El coordinador revisó la portada en escritorio y a 390 px, sin desborde horizontal. A 1280 × 720, los recuentos de los paneles laterales quedaban cortados en el primer pantallazo. Se limitó la altura en escritorio según el espacio vertical. En la segunda revisión los tres paneles midieron 451 px de alto y terminaron en y = 682, con las tres leyendas completas y los productos visibles.
- En el navegador a 390 px, Enter sobre Cartucheras abrió directamente la URL de categoría con dos productos. Escape cerró el menú y devolvió el foco al disparador. Se observó el fundido de 120 ms con movimiento reducido. La búsqueda de «rayitas» conservó el foco en el campo y Limpiar filtros lo llevó al selector de orden.
- El coordinador probó la foto de textura y el tamaño Grande de Cartuchera Rayitas. Dos unidades sumaron $ 25.800,00 en la vista previa de texto. La ficha de Bolsa Tomate abrió en y = 0 y Atrás recuperó y = 1162 y el foco del producto. Con tres líneas a 390 × 470, el pie terminó en y = 470 y la lista dispuso de 230 px para recorrer 488 px de contenido.
- Se verificaron seis respuestas HTTP 200 con `noindex` y contenido esperado en el puerto 3104. Cubrieron portada, bolsas disponibles, cartucheras por precio ascendente, búsqueda sin resultados, Arcilla Grande sin stock y producto inexistente.
- Oxlint con plugins React y Next y advertencias como errores, Next typegen y TypeScript sin emisión terminaron con código 0. Pasaron 9 de 9 pruebas con `node --test --test-isolation=none tests/design-playground.test.mjs tests/playground-fixtures.test.mjs tests/playground-demo-g.test.mjs`. Las cuatro de G cubren colecciones y URL, retorno con filtros y tamaño, validación de variantes y cantidades, aislamiento y reinicio del carrito y vista previa local.
- La revisión independiente quedó sin bloqueos. El conjunto ampliado pasó 30 pruebas focalizadas y el build suplementario de Next pasó con hilos de trabajo y el verificador TypeScript en proceso. Inicio, catálogo y ficha devolvieron 404 en modo producción con el opt-in forzado.

## Límites

El carrito está en memoria por instancia y se reinicia al vaciarlo o recargar. La vista previa de WhatsApp solo presenta texto. No hay envío, pago, persistencia de pedidos ni revalidación comercial. Quedan sin verificar la interacción táctil en un dispositivo físico y el movimiento estándar en navegador. La validación local no sustituye CI.
