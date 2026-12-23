# Demo A · Warm Editorial

Abrí [Demo A](http://127.0.0.1:3104/design-playground/a) desde el hub del Design Lab. La vista previa requiere desarrollo local, acceso por loopback y `CASPIAN_DESIGN_PLAYGROUND=1`.

## Diseño

La portada usa dos encuadres del Neceser Arcilla a pantalla completa. El detalle de tela sostiene el titular en Lora y la foto de producto conserva el color y la silueta. En móvil, las dos imágenes se apilan. Las categorías se presentan como tres fotos grandes y la selección del taller usa una grilla abierta con nombres, precios y controles directamente debajo de cada imagen.

El catálogo conserva filtros y orden en la URL. La ficha y la vista rápida ofrecen dos encuadres y muestran disponibilidad por variante. El carrito comparte la lógica y el catálogo sintético del laboratorio, mantiene su estado en memoria para esta demo y se puede vaciar. El mensaje de WhatsApp se muestra como texto dentro de la demo.

## Evaluación local

- Se revisó la portada renderizada en escritorio y a 390 px. La composición ocupó el ancho esperado y el contenido móvil se mantuvo en 390 px sin desborde. La revisión visual detectó fragmentos del arte debajo del logo de cabecera. Se ajustó el recorte y se comprobó el resultado en el navegador.
- El menú móvil abrió con Enter y cerró con Escape. Se comprobó el filtro En stock en la URL, la ficha de un producto agotado y el regreso al catálogo desde una ficha con el scroll restaurado a 970 px.
- En vista rápida se cambió la foto, se eligió Grande y se agregó Cartuchera Rayitas. El carrito mostró $ 12.900,00 y el mensaje de consulta reflejó dos unidades y $ 25.800,00. Escape devolvió el foco al control de vista rápida.
- Con reducción de movimiento activa, el panel registró `translate: none` y un fundido de 120 ms. La barra de desplazamiento de la página quedó oculta. La interacción táctil física y la animación con la preferencia estándar quedan pendientes de verificación en navegador.
- La revisión independiente detectó que la búsqueda perdía el foco al cambiar la consulta. Tras la corrección, Enter dejó el foco en el campo y actualizó la URL. Atrás restauró la consulta anterior. La revisión final no encontró bloqueos.
- Oxlint, generación de tipos, TypeScript, 17 pruebas focalizadas y el build suplementario de Next con hilos de trabajo pasaron. La portada, el catálogo y la ficha devolvieron 404 en el servidor de producción con el opt-in forzado. La suite estándar y CI quedan pendientes.
