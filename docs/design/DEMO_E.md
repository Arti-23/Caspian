# Demo E · Playful Minimal

## Recorrido local

Con las dependencias del workspace instaladas, iniciá el Playground desde la raíz en PowerShell.

```powershell
$env:CASPIAN_DESIGN_PLAYGROUND = '1'
pnpm dev
```

Abrí [el hub](http://127.0.0.1:3000/design-playground) y elegí **E · Playful Minimal**. La ruta requiere desarrollo local, acceso por loopback y opt-in. El piloto de recuperación usó la API programática de Next en el puerto 3104 por la restricción de procesos del host.

- [Inicio](http://127.0.0.1:3104/design-playground/e). Las fotos llevan a sus fichas y las muestras de tela abren la categoría.
- [Bolsas disponibles](http://127.0.0.1:3104/design-playground/e?vista=catalogo&categoria=bolsas&disponibles=1). Probá búsqueda, orden y filtros. La ficha conserva los parámetros de la lista.
- [Cartuchera Rayitas](http://127.0.0.1:3104/design-playground/e?producto=cartuchera-rayitas). Compará precios por tamaño. Para probar falta de stock, elegí Grande en Neceser Arcilla.
- **Ver mensaje de WhatsApp** abre el texto de consulta dentro del panel. **Vaciar carrito** reinicia las líneas. Recargar la página también reinicia el carrito en memoria.

## Decisiones de diseño

La portada junta una introducción rosa con la bolsa en damero y dos fotos de objetos chicos. La foto mayor conserva el encuadre cuadrado para incluir las asas. Las muestras circulares usan el detalle de las otras tres telas. El borde de puntadas y la cursiva de Lora recuperan rasgos del taller con la paleta y las tipografías del tema Caspian. El encabezado muestra las letras del logo original y el pie conserva la imagen completa.

El catálogo mantiene iguales los tamaños de las fotos y la posición del botón de compra. Las miniaturas cambian el encuadre. Los botones de tamaño cambian precio y disponibilidad y vuelven a la foto principal. Las fotos de muestra son por producto. Cada tamaño comparte la misma tela y carece de una toma propia. El carrito requiere una selección explícita en productos con variantes.

El código vive en `apps/web/src/app/design-playground/e/`. La composición se limita a la ruta E. `ProductGrid`, `ProductPurchase`, el selector de tamaños y el control de cantidad se reutilizan entre vistas. El panel de menú, búsqueda, compra rápida, carrito y mensaje se apoya en el diálogo nativo de DL-04. La lista del carrito se desplaza dentro de un área propia y mantiene el resumen en el pie. Los enlaces usan parámetros de la ruta protegida y el historial del navegador para conservar la tienda en memoria. El piloto registra la posición de la lista al abrir una ficha.

## Evaluación del piloto

Se inspeccionaron el logo original, las fotos de producto y las texturas. La primera revisión de composición y código ajustó el recorte de las letras del logo, la distribución de controles en dos columnas en móvil y la transición entre fotos superpuestas. También se separó el estado de cada apertura del panel para que una selección anterior no afecte a otro producto. El contenido saliente queda inerte durante el cierre.

- Oxlint con plugins de React y Next, generación de tipos de Next y `tsc --noEmit` terminaron con código 0.
- Pasaron 15 de 15 pruebas con `node --test --test-isolation=none` sobre playground-demo-e, playground-fixtures, design-playground, cart, checkout, product-selection y public-catalog-filters. Las dos pruebas nuevas cubren la vuelta a la lista con sus filtros y el agregado con opciones, cantidades y disponibilidad.
- El servidor local respondió 200 con `noindex` para nueve recorridos. Se verificaron tres destacados, seis productos en catálogo, una bolsa en stock, búsqueda sin tilde, resultados vacíos, una variante con su precio, una variante agotada, un producto agotado y la recuperación de un enlace desconocido. El hub muestra el piloto disponible. El CSS servido incluye la composición de portada, la grilla, los paneles y la regla de movimiento reducido.
- El build completo de Next con hilos de trabajo y el verificador TypeScript en proceso terminó con código 0. El hub y E, incluida la entrada directa a catálogo y producto, devolvieron 404 en el servidor de producción con el opt-in forzado. La CLI habitual del host y la suite completa siguen afectadas por `spawn EPERM`. [Registro del piloto](PROGRESS.md)
- La revisión independiente observó que el detalle podía retener un tamaño anterior cuando el historial cambiaba solo `opcion`. La corrección vincula el estado de la ficha al producto y a la opción de la URL. El revisor comprobó el cambio y repitió las dos pruebas de E con éxito.
- La vista inicial se midió a 375, 390, 768, 1024 y 1440 px, sin desborde horizontal registrado. Se inspeccionaron la portada en móvil y escritorio y las vistas renderizadas de catálogo y ficha. Las fotos principales y de detalle cargaron. El navegador avisó que la foto principal de portada es candidata a carga inmediata para mejorar LCP. No se midió rendimiento.
- En el navegador se comprobó el menú móvil con teclado, búsqueda sin tilde, filtro de stock reflejado en URL, ficha y regreso a catálogo filtrado. Al volver desde una ficha inferior, la lista restauró el desplazamiento a 900 px. La vista rápida permitió cambiar la foto y elegir Grande antes de agregar dos unidades. El carrito mostró $ 25.800,00, actualizó el total a $ 12.900,00 al quitar una unidad y quedó vacío al reiniciarlo. La vista previa del mensaje mostró texto dentro del panel. Escape seguido de Tab dejó el foco fuera del panel, y su reapertura inmediata funcionó.

### Verificación de seguimiento en navegador

- El navegador tenía activo `prefers-reduced-motion: reduce`. El cambio de foto, la elección de tamaño y el agregado siguieron funcionando sin desplazamiento animado. Tras el ajuste de Demo E, el diálogo y el fondo usan un fundido de 120 ms sin desplazamiento. Se observaron valores intermedios de opacidad al abrir y cerrar el carrito, y el foco volvió al botón inmediatamente al cerrar. Las imágenes de galería conservan transiciones de `0s` con esta preferencia.
- Enter abrió el menú, la búsqueda y la vista rápida con foco visible en el título. Tab llevó el foco a Cerrar y, en búsqueda, al campo. Escape devolvió el foco al botón de apertura. Tras cerrar la cadena de vista rápida y carrito, el foco volvió a Vista rápida. Tras cerrar el mensaje, volvió a Agregar. Tab inmediatamente después de Escape avanzó al enlace del logo, fuera del panel. En el límite inverso de la tabulación no recibió foco ningún control del fondo.
- A 390 × 470 px, un carrito de tres productos mantuvo el pie visible y desplazó su lista de forma independiente. Con Tab se llegó a Vaciar carrito tras recorrer la parte inferior de la lista. Menú, búsqueda y carrito tuvieron objetivos de 44 × 44 px en el encabezado móvil.
- Las barras de desplazamiento de Demo E quedan ocultas. Se comprobó el desplazamiento de la página con Av Pág y, a 390 × 470 px, la lista del carrito conservó el desplazamiento independiente y el pie visible.
- En una muestra de colores renderizados, el contraste fue 13,30:1 para el texto del encabezado, 11,61:1 para el texto principal de la portada, 5,61:1 para el énfasis del título y 6,80:1 para el texto del botón de catálogo. La muestra cubre esos elementos.

### Rúbrica del piloto

| Criterio | Peso | Puntaje | Evidencia |
|---|---:|---:|---|
| Navegación y compra | 25 % | 8 | Filtros visibles en URL, vuelta con desplazamiento y flujo completo de compra simulada. |
| Identidad | 20 % | 8 | Tipografía y logo reconocibles, con fotos y muestras de tela que distinguen la portada. |
| Presentación de productos | 15 % | 8 | Grilla uniforme, fotos de detalle y precio por variante. Cada tamaño comparte las mismas tomas. |
| Móvil | 15 % | 8 | Controles de encabezado de 44 × 44 px, catálogo sin desborde y pie del carrito visible con tres productos a 390 × 470 px. |
| Composición y jerarquía | 10 % | 8 | Lectura clara de portada, catálogo y acciones principales de la ficha. |
| Interacción y movimiento | 10 % | 8 | Foco inicial y de retorno, Tab y Escape, selección y confirmación operables. Con movimiento reducido, el panel y el fondo se funden en 120 ms sin desplazamiento y las fotos cambian de inmediato. |
| Consistencia | 5 % | 8 | Marca, precios, variantes y controles coherentes entre las vistas. |

**Total ponderado 8,0/10.** El contacto táctil en un dispositivo físico queda sin verificar. La cuota no está disponible en la sesión. El piloto sigue pausado antes de DL-08 para revisión del titular.
