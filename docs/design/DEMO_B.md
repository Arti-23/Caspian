# Demo B · Lifestyle Storytelling

Abrí [Demo B](http://127.0.0.1:3104/design-playground/b) desde el hub del Design Lab. Requiere desarrollo local por loopback con `CASPIAN_DESIGN_PLAYGROUND=1`.

## Recorrido y decisiones

La portada sigue un día cotidiano. En el balcón, la Bolsa Cuadritos y la Cartuchera Rayitas comparten escena. Desde ahí se puede abrir el catálogo completo o ir directo a la bolsa. El escritorio, el baño y el mercado forman una secuencia de imágenes a todo ancho. Cada escena lleva a una categoría ya filtrada. En móvil se apilan las escenas y se separa el titular de la foto para conservar el encuadre de la bolsa.

Los destacados y el catálogo comparten tarjetas con dos imágenes, disponibilidad, precio, selección de tamaño, vista rápida y agregado. Los filtros viajan en la URL de la ficha para volver a los resultados. El carrito usa la lógica compartida en memoria, permite vaciarlo y mantiene el resumen separado de la lista desplazable. WhatsApp se limita a una vista previa de texto local. La paleta, la marca, Lora y DM Sans provienen del tema Caspian.

La portada usa un desplazamiento vertical de hasta el 3 % en escritorio. Las escenas aparecen al entrar en pantalla con un cambio suave de opacidad y posición. Ambos efectos requieren soporte para animaciones vinculadas al desplazamiento y la preferencia de movimiento estándar. Con movimiento reducido, los paneles abren y cierran con un fundido de 120 ms sin desplazamiento.

## Imágenes

Se generó una única lámina sintética con ImageGen a partir de las fotos compartidas de Cuadritos, Rayitas y Arcilla. La consigna fue componer una panorámica de balcón porteño con luz de tarde y, debajo, tres escenas verticales de escritorio, baño y mercado. Se recortó la lámina en cuatro WebP locales en `apps/web/public/design-playground/b/` (412.248 bytes en total). Las escenas son ilustrativas y pueden variar en textura o proporciones. Las tarjetas, fichas y líneas del carrito conservan las imágenes originales del catálogo compartido.

## Validación local

- La revisión en navegador de escritorio y a 390 px comprobó el encuadre, la marca y la ausencia de desborde horizontal. En móvil, el texto del enlace a Bolsa Cuadritos coincidía con reflejos claros de la silla. Se añadió un fondo local oscuro de la paleta al 84 % y se volvió a comprobar la legibilidad del enlace a 390 px.
- Se verificaron el menú móvil con teclado, Escape y el retorno del foco, el fundido de 120 ms con movimiento reducido, el filtro de stock y la búsqueda con foco conservado al enviar la consulta.
- Desde vista rápida se eligió explícitamente Grande para Cartuchera Rayitas. El carrito y la vista previa reflejaron dos unidades a $ 12.900,00 cada una.
- La ficha de Bolsa Tomate abrió en la parte superior. Atrás devolvió el catálogo a 1.201 px de desplazamiento. Con tres líneas en el carrito y una ventana de 390 × 470 px, el pie se mantuvo en el borde inferior a 470 px y la lista permitió recorrer 549 px de contenido en un área de 152 px con la barra oculta.
- La revisión independiente detectó que el foco se perdía al retirar un filtro. Se corrigió para que el foco pase a Ordenar productos conservando el desplazamiento. Se verificó en navegador al activar Limpiar filtros con Enter y la revisión final no encontró bloqueos.
- Pasaron Oxlint con reglas React y Next, generación de tipos de Next, TypeScript sin emisión y 20 pruebas focalizadas con `node --test --test-isolation=none`. Cubren el acceso al laboratorio, los datos, filtros, productos, carrito y flujos de las demos A, B y E. El build suplementario de Next pasó con hilos de trabajo y verificación TypeScript en proceso. Inicio, catálogo y ficha de B devolvieron 404 en modo producción con el opt-in forzado.
- Quedan pendientes la interacción táctil en un dispositivo físico y la revisión del movimiento estándar. La validación local no reemplaza CI ni constituye aprobación de integración.
