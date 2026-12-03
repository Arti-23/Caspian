# Propuesta de Skill para componentes de Caspian

Se revisaron las Skills locales. `implement-feature` cubre el flujo general y `review-change` cubre la revisión independiente. La Skill oficial de shadcn/ui ayuda a localizar, componer y adaptar componentes de su registro. Storybook ofrece `write-stories` y `component-docs` para historias y documentación. El procedimiento de Caspian conecta esas tareas con el contrato de dos ámbitos, el foco aprobado y las comprobaciones que exige el proyecto. [Skills de shadcn/ui](https://ui.shadcn.com/docs/skills) · [Skills de Storybook](https://storybook.js.org/docs/ai/connect)

El [borrador de Skill](implement-ui-component/SKILL.md) está bajo documentación para revisión humana. Las reglas generales siguen en AGENTS.md. Las reglas comprobables, como el contraste de tokens, se mantienen en pruebas automatizadas. La Skill aporta el proceso de decidir qué estados y comprobaciones corresponden a cada componente.

| Caso | Activación esperada | Evidencia |
|---|---|---|
| Crear un selector reutilizable | Sí | Primitiva con estado de selección accesible e historias en ambos temas. |
| Añadir estado de carga al botón existente | Sí | Reutilización del botón, con historia y comportamiento accesible documentado. |
| Cambiar el diálogo compartido para devolver foco | Sí | Historia actualizada y comprobación de Escape y foco. |
| Corregir el cálculo de descuentos | No | Pruebas de dominio. |
| Ordenar tarjetas existentes en la portada | No | Cambio de composición con componentes existentes. |
| Corregir la descripción de una historia | No | Evidencia limitada al cambio de documentación. |
| Ajustar el color de foco | Depende | Si cambia el comportamiento o estado del componente, incluir historia. Si sólo cambia el valor de un token, revisar la matriz de contraste. |

Comparar las tareas con y sin la propuesta usando la misma versión del código. Medir activaciones correctas, estados cubiertos, errores de tokens y accesibilidad, tiempo y consumo. La incorporación a la carpeta de Skills activas requiere aprobación humana. [Política de Skills](../../SKILLS.md)
