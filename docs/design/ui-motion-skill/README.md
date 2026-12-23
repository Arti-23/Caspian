# Evaluación de la skill UI Motion

[ui-motion](../../../.agents/skills/ui-motion/SKILL.md) está activa con aprobación del titular. `AGENTS.md` establece las reglas comunes. La skill agrega una secuencia de trabajo reutilizable para revisar transiciones, foco y estados asíncronos en componentes que ya existen o se están incorporando. Complementa `implement-feature` en los cambios donde la interacción tiene estados que verificar.

## Casos de evaluación

| Caso | Activación esperada | Evidencia esperada |
| --- | --- | --- |
| Incorporar el panel lateral del carrito | Sí | Apertura, cierre con teclado y puntero, retorno de foco y reducción de movimiento. |
| Agregar selección y carga a una galería de variantes | Sí | Selección inmediata, espacio reservado, carga visible y cambio rápido entre imágenes. |
| Cambiar un selector que confirma acciones asíncronas | Sí | Carga, éxito, error y descarte de respuestas de una interacción anterior. |
| Corregir un texto estático del catálogo | No | Cambio de contenido. |
| Editar el precio de una promoción en la base | No | Validación de la regla de negocio. |
| Cambiar el color del borde de una tarjeta estática | No | Verificación visual del color. |
| Ajustar un botón que ya usa una transición | Depende | Activar si cambia la respuesta al foco, clic, selección o carga. Omitir si solo cambia el texto. |

Comparar el mismo cambio con y sin la skill. Registrar activaciones correctas, cobertura de los estados aplicables, consistencia con tokens compartidos y hallazgos de teclado, foco o reducción de movimiento. Mantener fijo el escenario y distinguir los resultados observados de las verificaciones pendientes.
