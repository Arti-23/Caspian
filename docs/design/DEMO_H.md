# DL-13 · Interactive Boutique

La Demo H se abre desde el hub local en `/design-playground/h`. Tanto la página como los metadatos usan la guarda del laboratorio. La propuesta explora si se puede elegir un producto de tela en pocos pasos sin recargar el catálogo.

## Decisiones

La portada funciona como un muestrario. Cada una de las tres muestras cambia la escena de uso y el producto que abre «Vista rápida». El nombre queda junto a la acción. En escritorio las muestras se ubican a la derecha de la escena y en celular pasan debajo. Siguen tres accesos visuales al catálogo filtrado y una selección de destacados. La escena elegida se conserva al volver desde una ficha. Se usan las fotos sintéticas del laboratorio, el logo de Caspian, Lora y DM Sans y los colores del tema compartido.

Cada tarjeta permite alternar entre producto y tela sin seleccionar un tamaño. La selección explícita vuelve a la foto de la pieza, actualiza el precio y la disponibilidad, y se comparte entre la tarjeta y la vista rápida. Las imágenes ilustran el diseño y la textura, sin fotografías específicas para cada medida. El agregado queda deshabilitado si falta una decisión o la opción está agotada. La ficha y la vista rápida suman descripción y cantidad.

El catálogo conserva búsqueda, categoría, disponibilidad y orden en la URL. El detalle incorpora el producto y la variante elegida. La navegación guarda posición y foco de retorno dentro de la sesión. El panel nativo compartido da soporte al menú móvil, al buscador, a la vista rápida y al carrito. Al agregar, muestra la línea elegida y permite cambiar cantidades, quitar o vaciar. La lista se desplaza independientemente del resumen. En pantallas de hasta 400 px de alto el resumen pasa al flujo para poder recorrer todo el contenido. Las barras se ocultan dentro de H conservando el desplazamiento. Con movimiento reducido, el panel y el fondo usan un fundido de 120 ms sin traslación.

El carrito está aislado en memoria y se reinicia al recargar. La vista previa de WhatsApp muestra solamente texto local con total estimado y entrega a coordinar. No hay envío, persistencia de pedidos ni acceso a datos comerciales.

## Evidencia y límites

- Revisé las tres fotos originales de las escenas y el HTML servido. La zona inferior de las fotos contiene parte del producto, especialmente en la bolsa. Moví el nombre y la vista rápida desde encima de la foto a un pie independiente y cambié la posición vertical del encuadre de la bolsa del 54 % al 72 % para conservar el damero.
- El servidor local en el puerto 3104 respondió HTTP 200 con `noindex` y el contenido esperado en inicio, catálogo de seis productos, bolsas en stock por menor precio, búsqueda sin resultados, Arcilla grande por $18.500 y producto inexistente.
- Oxlint con React, Next y advertencias como errores, Next typegen y TypeScript sin emisión terminaron con código 0. Pasaron las 9 pruebas de acceso, fixtures y Demo H con Node y `--test-isolation=none`. Las cuatro de H cubren muestras y enlaces, filtros y variante en la URL, validaciones de compra, cantidades, aislamiento, reinicio y vista previa.
- El hilo principal verificó en navegador de escritorio la portada, la vista rápida y el foco inicial en su título. Agregar estaba deshabilitado hasta elegir Chica y el enlace a la ficha reflejó `opcion=rayitas-chica`. Al agregar se abrió el carrito con una unidad a $ 9.800 y ahorro de $ 1.700. La vista previa mostró el texto y el aviso de que no hay envío. Después de volver al carrito y retirar la unidad se confirmó el estado vacío.
- En esta sesión la revisión visual se limitó a los recursos y HTML. La evidencia del hilo principal cubre un recorrido de escritorio. Quedan pendientes el render móvil, el foco de retorno, la restauración de desplazamiento, el tacto físico y ambos modos de movimiento en navegador.
- La revisión independiente no encontró bloqueos. Pasaron 34 pruebas focalizadas y el build suplementario de Next. Portada, catálogo y ficha devolvieron 404 en modo producción con el opt-in forzado. La suite estándar y CI quedan pendientes.
