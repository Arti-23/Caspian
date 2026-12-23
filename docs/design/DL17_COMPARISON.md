# DL-17 · Comparación de las siete propuestas

La diferencia más útil para elegir es **qué puede hacer una persona con la primera foto que le interesa**. En A y B abre una ficha, en C abre una vista rápida y en E va a la ficha de cualquiera de los tres productos. D dirige la atención al catálogo. G permite elegir una familia completa. En H se puede cambiar el producto en exhibición y elegir tamaño sin salir de la portada.

Para comparar, conviene probar dos intenciones en el [laboratorio local](http://127.0.0.1:3104/design-playground). «Busco una cartuchera y quiero comparar precios» pone a prueba el camino al catálogo. «Me gusta esa tela, ¿hay tamaño grande?» pone a prueba la relación entre foto, producto y disponibilidad. Los puntajes describen los prototipos de fase 1 **antes de DL-18**. La elección queda en manos del titular.

## Rúbrica

Se aplican los [pesos del plan](MASTER_PLAN.md#evaluation-rubric-110-each-weighted-total-10) a notas enteras de 1 a 10. En esta muestra, 7 indica una fricción concreta, 8 un recorrido claro y 9 una ventaja distintiva para la tarea. El total es la suma ponderada, redondeada a un decimal. Diferencias de décimas no demuestran una preferencia de compradores. El orden es alfabético y la prioridad del piloto E no agrega puntos.

| Propuesta | Navegación y compra 25 % | Identidad 20 % | Producto 15 % | Móvil¹ 15 % | Jerarquía 10 % | Interacción y movimiento¹ 10 % | Consistencia 5 % | Total /10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [A · Warm Editorial](DEMO_A.md) | 7 | 9 | 8 | 7 | 9 | 7 | 8 | **7,8** |
| [B · Lifestyle Storytelling](DEMO_B.md) | 8 | 9 | 8 | 7 | 8 | 7 | 8 | **8,0** |
| [C · Playful Bento](DEMO_C.md) | 8 | 8 | 8 | 8 | 8 | 8 | 8 | **8,0** |
| [D · Artisan Gallery](DEMO_D.md) | 8 | 9 | 8 | 8 | 8 | 8 | 8 | **8,2** |
| [E · Playful Minimal](DEMO_E.md) | 7 | 8 | 8 | 9 | 9 | 7 | 8 | **7,9** |
| [G · Curated Collections](DEMO_G.md) | 9 | 8 | 8 | 9 | 9 | 8 | 9 | **8,6** |
| [H · Interactive Boutique](DEMO_H.md) | 8 | 8 | 9 | 8 | 8 | 8 | 9 | **8,2** |

¹ Cobertura parcial. Móvil considera la portada a 390 px y los recorridos documentados. Interacción considera selección, cambios de estado, teclado y la evidencia disponible de movimiento reducido. **Sin verificar** en las siete el tacto físico y la fluidez de las animaciones con preferencia estándar. En H también faltan la comprobación específica del fundido reducido y el regreso desde la ficha. Esos aspectos quedan fuera de la nota.

## Qué se gana y qué se cede

| Propuesta | Primera pantalla en escritorio y celular | Catálogo, ficha y carrito |
|---|---|---|
| **A** | La tela malva ampliada a la izquierda y Arcilla aislado a la derecha explican material y forma con una sola pieza. El titular domina sin sumar recuadros. Al apilar, el enlace al producto queda arriba y el CTA abajo, pero Tab los recorre al revés. | «Producto / Detalle» y los precios bajo cada foto sostienen una lectura tranquila. Se recuperó la lista a 970 px. Al quitar filtros o líneas del carrito puede perderse el foco. Es una portada expresiva con poca variedad visible al entrar. |
| **B** | El azul de Cuadritos junto a las flores permite imaginar el uso y el marcador identifica qué se puede abrir. El CTA queda a la izquierda en escritorio. En celular, el bloque bordó separa el texto de la escena, con la misma inversión de foco que A. | La secuencia de escenas exige más recorrido para ver todas las categorías. Las miniaturas rotuladas y «Limpiar filtros» con foco en Ordenar facilitan comparar después. El pie del carrito siguió visible a 390 × 470. Quitar o vaciar puede dejar el foco sin destino. Las escenas sintéticas son ilustrativas. |
| **C** | La introducción rosa y el mosaico de tres piezas conservan su jerarquía en dos columnas móviles. «Vista rápida» en la foto grande enseña el significado de los signos más de las dos menores. En esas fotos el símbolo aislado también podría interpretarse como agregar. | La grilla regular vuelve a alinear precios después del mosaico. «Foto 1 / 2» distingue posiciones, aunque anticipa menos que «Pieza / Textura». Se verificaron regreso a 3105 px y pie visible con tres líneas. Los controles de galería de 40 × 44 px admiten mejora. |
| **D** | El centro crema, las fotos superpuestas y los retazos enmarcan la acción principal. En celular se ven las tres filas de categorías con imagen, nombre y flecha. La atención va al oficio y queda menos claro qué pieza individual mirar primero. | «Pieza / Textura» explica qué cambia sin confundirlo con el tamaño. Las alturas variables enriquecen la exploración, pero obligan a buscar precios a distintas alturas. Se conserva el orden por fila y se recuperó el foco en el producto a 1220 px. Queda por reproducir el salto al ordenar tras redimensionar. |
| **E** | El CTA breve, la bolsa aislada y dos piezas chicas dejan espacio para tres muestras de categoría rotuladas y el comienzo de Favoritos en celular. Las flechas abren fichas. La silueta se parece a C, aunque aquí se prioriza reconocer el objeto completo y navegar directamente. | Fotos y compra alineadas, encabezado móvil con controles de 44 × 44 px y buena continuidad entre vista rápida, carrito y mensaje. Frente al 8,0 del piloto se ponderan también la pérdida de foco en búsqueda y filtros y los saltos de escala con reducción. |
| **G** | Las tres colecciones se ven completas en ambos tamaños. El centro bordó corta la repetición. En móvil alternan imagen y texto. Foto, nombre, cantidad y telas forman un solo enlace por familia. Quien reconoce una pieza concreta todavía tiene que buscarla en la lista o en destacados. | El nombre de la colección continúa en el catálogo. Cartucheras abrió dos modelos sin pantalla intermedia. Se recuperaron posición y foco a 1162 px y se pudo recorrer el carrito con pie visible. La claridad de tres familias con dos productos cada una no demuestra que funcione igual con un surtido mayor. |
| **H** | Rayitas permanece reconocible en un encuadre amplio y cálido. El nombre y «Vista rápida» quedan juntos bajo la foto en ambos tamaños. En móvil, los selectores circulares empujan las categorías hacia abajo. Las muestras aquí cambian de producto, una función distinta de la que cumplen en E. | «Producto / Tela» separa foto de tamaño. Al cambiar a Arcilla se mantuvieron coordinados escena, nombre, vista rápida, opción y línea del carrito. «Grande · Sin stock» anticipa la restricción con texto. Al limpiar filtros en poca altura queda por comprobar el posible salto al inicio. |

## Combinaciones para discutir

| Si la prioridad es… | Elementos compatibles | Qué preservar al combinarlos |
|---|---|---|
| Comparar por categoría | Accesos de G, grilla uniforme de E y «Pieza / Textura» de D. | Un enlace por familia y precios a la misma altura. Probar que se llegue a Rayitas y Bosque con el filtro visible y se pueda volver al mismo punto. |
| Mostrar la confección | Doble encuadre de A o escena de uso de B, categorías compactas de D y nombre con acción fuera de la foto como en H. | Una única escena principal, contraste estable y el mismo orden visual y de teclado. La foto de uso debe llevar a la pieza que muestra. |
| Elegir desde la portada | Mosaico de C con la vista rápida y el texto de disponibilidad de H. | Mantener una única función para las tres fotos. Evitar superponer flechas de ficha, signos de apertura y cambio de escena. Probar que mirar la tela nunca elija un tamaño. |

La misma muestra circular no debería significar a la vez «abrir categoría», «cambiar producto» y «elegir variante». Un rótulo que nombre el destino o el cambio ayuda a conservar el sentido de cada interacción. Estas alternativas no constituyen una selección ni una autorización de fase 2.

## Prioridades para DL-18

Las auditorías no identificaron un bloqueo crítico de compra simulada, aislamiento o envío. El obstáculo más repetido para completar el recorrido con teclado es perder la referencia al cambiar contenido. Las prioridades siguientes distinguen hallazgos de código de riesgos todavía sin reproducir.

1. **Corregir primero el foco en acciones frecuentes.** En E mantener el buscador al enviar con Enter. En A y E devolver el foco a un control persistente al quitar filtros. En A y B hacer lo mismo al quitar o vaciar líneas. En la portada móvil de A y B alinear lectura y tabulación, sin índices positivos. Repetir con Tab y Mayús+Tab a 390 px y con varias líneas a 390 × 470. Verificar el siguiente destino visible y que se mantenga la posición. [F14-01 a F14-03](DL14_FUNCTIONAL.md) y [F15-01](DL15_ACCESSIBILITY.md).
2. **Eliminar los saltos de E con reducción de movimiento.** Restringir los cambios de escala y desplazamiento al modo estándar. Comprobar que puntero, foco y pulsación sigan dando una señal sin alterar la geometría. [F16-01](DL16_MOTION.md).
3. **Reproducir antes de cambiar.** En D redimensionar y ordenar dos veces durante la transición. En E quitar una línea baja del carrito. En H limpiar filtros con poca altura y volver desde una ficha. En G y H repetir la misma búsqueda seguida de otra navegación. Comprobar que prevalezcan el último destino, el foco y la posición correspondientes. [F14-04](DL14_FUNCTIONAL.md) y [F16-02, F16-04 y F16-05](DL16_MOTION.md).
4. **Menor prioridad.** Revisar superficies de pulsación en A y C y el salto al contenido en las siete. La repetición del fundido reducido puede tratarse si ya hay que tocar el panel común. [F15-02 y F15-03](DL15_ACCESSIBILITY.md) y [F16-03](DL16_MOTION.md).

## Evidencia y límites

- **Navegador del coordinador en DL-17.** Inspección visual de las siete portadas a 1280 × 720 y 390 × 844. A 1280 × 720, en las siete se abrió Catálogo desde la cabecera y luego Cartuchera Rayitas desde la primera tarjeta. Se comprobaron los títulos de ambas vistas, el parámetro `vista=catalogo` en el enlace a ficha, la vista rápida, el cambio de foto y la compra inicialmente deshabilitada en la tarjeta sin tamaño elegido. La inspección de esos controles no implica que se activaran todos.
- **H a 390 × 844, navegador del coordinador.** «Mostrar Neceser Arcilla» cambió el producto. Vista rápida recibió foco en el título, mostró Grande sin stock y dejó Agregar deshabilitado hasta elegir tamaño. Mediano quedó seleccionado y el enlace incorporó `opcion=arcilla-mediano`. Agregar llevó el foco al título del carrito y mostró «Agregaste Neceser Arcilla · Mediano», una línea y total estimado de $15.600. Esto amplía la evidencia móvil disponible al cerrar DL-16.
- **Verificación propia de HTML en el servidor existente, puerto 3104.** Las 28 consultas devolvieron 200 y `noindex` en las siete direcciones. Se consultaron portada, catálogos de Cartucheras y Neceseres y ficha directa de Rayitas. Cartucheras presentó Rayitas y Bosque. La ficha ofreció Chica y Grande desde $9.800. En Neceseres, A a E y G incluyen la falta de stock de Grande en el nombre accesible del botón y H la incluye en el texto del botón. El HTML por sí solo no mide contraste, geometría ni respuesta al pulsar.
- **Evidencia anterior.** Las cifras de retorno, el comportamiento del carrito bajo y las pruebas de teclado y movimiento reducido proceden de los informes de demo enlazados en la tabla y de [DL-14](DL14_FUNCTIONAL.md), [DL-15](DL15_ACCESSIBILITY.md) y [DL-16](DL16_MOTION.md). El revisor no tuvo navegador integrado propio. Quedan sin cubrir de forma homogénea los demás anchos, zoom, contraste sobre fotografías, errores de carga y acciones rápidas. No hubo prueba con compradores, medición de conversión ni envío a WhatsApp. Esta revisión documental no modificó código ni ejecutó un build nuevo.
